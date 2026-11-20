/* Navbar shortcut underlines and the bottom shortcut list.
   Underline behavior follows agents-reference/shortcuts/nutrients-underline/.
   The list panel follows agents-reference/shortcuts/rehearse-panel/.
   This file is separate so it does not mix with other in-progress Mosaic edits. */
(function () {
    "use strict";

    var modifiersHeld = false;
    var SHIFT_SHORTCUT_HOLD_MS = 400;
    var shiftHoldTimer = 0;
    var listVisible = false;

    function isBlockedTarget(el) {
        if (!el || !el.tagName) return false;
        if (el.closest && (el.closest("#command-prompt") || el.closest("dialog[open]"))) return true;
        var tag = el.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
        if (el.isContentEditable) return true;
        return !!(el.closest && el.closest("[contenteditable='true'], [contenteditable='']"));
    }

    function isModifierKey(e) {
        return e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta";
    }

    function anyModifierDown(e) {
        return !!(e.shiftKey || e.ctrlKey || e.metaKey || e.altKey);
    }

    function syncHintVisibility() {
        document.body.classList.toggle(
            "app-nav-shortcuts-visible",
            modifiersHeld && !isBlockedTarget(document.activeElement)
        );
    }

    function wrapLabelShortcutChar(labelEl, letter) {
        if (!labelEl) return false;
        if (labelEl.querySelector(".app-nav__key")) return true;
        var text = labelEl.textContent || "";
        var idx = text.toLowerCase().indexOf(letter.toLowerCase());
        if (idx < 0) return false;
        var keyEl = document.createElement("span");
        keyEl.className = "app-nav__key";
        keyEl.textContent = text.charAt(idx);
        labelEl.textContent = "";
        if (idx > 0) labelEl.appendChild(document.createTextNode(text.slice(0, idx)));
        labelEl.appendChild(keyEl);
        if (idx + 1 < text.length) {
            labelEl.appendChild(document.createTextNode(text.slice(idx + 1)));
        }
        return true;
    }

    function initInlineShortcutKeys() {
        var btns = Array.prototype.slice.call(
            document.querySelectorAll("#sheet-toolbar [data-app-shortcut], #btn-command-palette[data-app-shortcut]")
        );
        btns.forEach(function (btn) {
            var letter = String(btn.getAttribute("data-app-shortcut") || "");
            if (letter.length !== 1 || !/[a-z0-9]/i.test(letter)) return;
            var labels = btn.querySelectorAll(".app-nav__label");
            if (!labels.length) return;
            var ok = true;
            Array.prototype.forEach.call(labels, function (labelEl) {
                if (!wrapLabelShortcutChar(labelEl, letter)) ok = false;
            });
            btn.classList.toggle("app-nav__btn--key-full", ok);
        });
    }

    function clearHints() {
        if (!modifiersHeld) return;
        modifiersHeld = false;
        syncHintVisibility();
    }

    function suppressCompactToast() {
        var toast = document.getElementById("shortcut-panel");
        if (typeof hideShortcutPanel === "function") {
            hideShortcutPanel();
        } else if (toast) {
            toast.classList.remove("is-visible");
            toast.setAttribute("aria-hidden", "true");
        }
    }

    function setListVisible(visible) {
        var bar = document.getElementById("shortcutsLowerThird");
        var next = Boolean(visible);
        listVisible = next;
        document.body.classList.toggle("shortcuts-list-visible", next);
        if (next) suppressCompactToast();
        if (!bar) return;
        bar.hidden = !next;
        bar.classList.toggle("is-visible", next);
        bar.setAttribute("aria-hidden", next ? "false" : "true");
    }

    function clearShiftTimer() {
        if (!shiftHoldTimer) return;
        clearTimeout(shiftHoldTimer);
        shiftHoldTimer = 0;
    }

    function syncList(event) {
        if (isBlockedTarget(event.target) || isBlockedTarget(document.activeElement)) {
            clearShiftTimer();
            setListVisible(false);
            return;
        }
        var shiftOnly = event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey;
        var otherModifiers = event.ctrlKey || event.altKey || event.metaKey;
        if (shiftOnly) {
            if (listVisible) {
                setListVisible(true);
                return;
            }
            if (!shiftHoldTimer) {
                shiftHoldTimer = window.setTimeout(function () {
                    shiftHoldTimer = 0;
                    setListVisible(true);
                }, SHIFT_SHORTCUT_HOLD_MS);
            }
            return;
        }
        clearShiftTimer();
        setListVisible(otherModifiers);
    }

    function handleToolbarLetter(e) {
        if (e.defaultPrevented || e.repeat) return;
        if (isBlockedTarget(document.activeElement)) return;
        if (anyModifierDown(e)) return;
        if (!e.key || e.key.length !== 1) return;
        var letter = e.key.toLowerCase();
        if (!/[a-z0-9]/.test(letter)) return;
        var btn = document.querySelector(
            "#sheet-toolbar [data-app-shortcut='" + letter.toUpperCase() + "'], #sheet-toolbar [data-app-shortcut='" + letter + "']"
        );
        if (!btn) return;
        e.preventDefault();
        btn.click();
    }

    document.addEventListener("keydown", function (e) {
        if (isModifierKey(e)) {
            modifiersHeld = true;
            syncHintVisibility();
        }
        syncList(e);
        handleToolbarLetter(e);
    });

    document.addEventListener("keyup", function (e) {
        if (!isModifierKey(e) && anyModifierDown(e)) {
            syncList(e);
            return;
        }
        modifiersHeld = anyModifierDown(e);
        syncHintVisibility();
        syncList(e);
    });

    document.addEventListener("pointerdown", function () { clearHints(); }, true);
    document.addEventListener("focusin", syncHintVisibility);
    window.addEventListener("blur", function () {
        clearHints();
        clearShiftTimer();
        setListVisible(false);
    });

    initInlineShortcutKeys();
})();
