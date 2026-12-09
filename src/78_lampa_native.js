    // ---------- Интеграция со встроенным пропуском сегментов Lampa ----------
    // Отдельный адаптер для data.segments: перехват таймкодов от источника видео до обработчика Lampa,
    // проверка видимости отметок на шкале Lampa и страховочная перемотка при неизвестной длине видео (NaN).
    var LampaNative = {
        _raw: null,         // data.segments, по которым сейчас пропускает Lampa
        _seen: {},          // сегменты Lampa, в которые уже входили (одна попытка на сегмент, как у самой Lampa)
        _help: null,        // активная страховочная перемотка: { start, end, at, n }
        helped: 0,

        reset: function (raw) {
            this._raw = raw || null;
            this._seen = {};
            this._help = null;
            this.helped = 0;
        },

        // Источник видео (балансер) передаёт таймкоды в data.segments, и их пропускает Lampa по своим настройкам. Плагин
        // берёт их себе: на время рассылки 'start' Lampa получает пустые сегменты (её Segments.set берёт из data.segments
        // только массивы, app.min.js L21269-21315), исходные плагин читает из _skip_intro_source, после рассылки data.segments
        // возвращается как было. 'start' рассылается только для встроенного плеера (play -> lauch, L36338-36348): внешние плееры
        // (Android, Apple TV) запускаются раньше и получают data.segments как есть (start$6, L36148-36254). Обработчик Lampa
        // подписан раньше плагина, поэтому подмена — в send
        hookStart: function (sourceFor) {
            var l = Lampa.Player && Lampa.Player.listener;
            if (!l || typeof l.send !== 'function' || l.send.__skipIntro) return;
            var send = l.send;
            var hooked = function (type, data) {
                var raw = null;
                if (type === 'start') {
                    try { raw = sourceFor(data); } catch (e) { raw = null; }
                    if (raw) data.segments = { skip: [], ad: [], _skip_intro_source: raw };
                }
                try {
                    return send.apply(this, arguments);
                } finally {
                    if (raw && data.segments && data.segments._skip_intro_source === raw) data.segments = raw;
                }
            };
            hooked.__skipIntro = true;
            l.send = hooked;
        },

        // Lampa 3.4.4 рисует свои отметки только на 'loadeddata' и при смене сегментов с длиной из video.duration;
        // если длина тогда была неизвестна, ширина отметок 0; без position: absolute отметки тоже не видны
        marksOk: function () {
            try {
                var list = document.querySelectorAll('.player-panel__timeline-segments .player-panel__timeline-segment');
                for (var i = 0; i < list.length; i++) {
                    if (!(parseFloat(list[i].style.width) > 0)) continue;
                    if (!window.getComputedStyle || window.getComputedStyle(list[i]).position === 'absolute') return true;
                }
            } catch (e) {}
            return false;
        },

        // Встроенный пропуск Lampa 3.4.4: при входе в сегмент Lampa один раз отмечает его просмотренным и ставит
        // video.currentTime = Math.min(video.duration, конец сегмента) (app.min.js L21276-21283, L25002-25005). Пока длина
        // видео неизвестна (NaN), это ошибка «non-finite», и сегмент остаётся непропущенным. Тогда перематывает плагин —
        // только если в настройках Lampa для пропуска выбрано «автоматически» (то же условие, что у самой Lampa)
        tick: function () {
            var v = getVideo(), h = this._help;
            if (!v || !this._raw) return;
            var t = v.currentTime;
            if (!(t >= 0)) return;
            if (h) {
                if (t >= h.end - 1) {
                    log('Plugin skip worked, position', fmtTime(t));
                    this._help = null;
                } else if (t < h.start - 1) {
                    this._help = null;
                } else if (now() - h.at >= 1000) {
                    if (h.n >= 3) {
                        log('Plugin skip did not work after', h.n, 'attempts, position', fmtTime(t));
                        this._help = null;
                    } else {
                        h.n++;
                        h.at = now();
                        seekTo(h.end);
                    }
                }
                return;
            }
            var seg = Logic.lampaSkipAt(this._raw, t);
            if (!seg) return;
            var key = seg.start + '-' + seg.end;
            if (this._seen[key]) return;
            this._seen[key] = true;
            if (!(typeof v.duration === 'number' && isNaN(v.duration))) return;
            var mode = 'auto';
            try { mode = Lampa.Storage.get('player_segments_' + (seg.type === 'ad' ? 'ad' : 'skip'), 'auto'); } catch (e) {}
            if (mode !== 'auto' || seg.end - t < 1) return;
            log('Lampa\'s built-in skip cannot work while the video length is unknown (' + seg.type + ' ' + fmtTime(seg.start) + '\u2013' +
                fmtTime(seg.end) + ') — plugin skips to', fmtTime(seg.end));
            this._help = { start: seg.start, end: seg.end, at: now(), n: 1 };
            this.helped++;
            seekTo(seg.end);
            lampaSkippedBell();
        }
    };
