/* ===== input.js — gamepad + keyboard + mouse normalized polling ===== */
(function () {
  // Default action -> button indices / keys (remappable per profile in Parent Settings later)
  const DEFAULT_BINDING = {
    confirm: { pad: [0, 1], keys: ['Enter', 'Space'] },           // A (+B platforming)
    jump:    { pad: [0, 1], keys: ['Space', 'KeyW', 'ArrowUp'] }, // A / B
    action:  { pad: [2, 7], keys: ['ShiftLeft', 'ShiftRight', 'KeyX'] },
    pause:   { pad: [9], keys: ['Escape', 'KeyP'] },
  };

  const state = {
    pads: [],                       // raw connected gamepads
    padConnected: [false, false],
    deadzone: 0.18,
    bindings: JSON.parse(JSON.stringify(DEFAULT_BINDING)),
    lastFrame: {},                  // padIndex -> previous button snapshot
    justPressedCache: {},
    // Trackpad/mouse
    mouse: { x: 0, y: 0, down: false, justPressed: false, justReleased: false },
    keysDown: new Set(),
    keysJustDown: new Set(),
  };

  window.addEventListener('gamepadconnected', e => {
    state.pads = Array.from(navigator.getGamepads()).filter(Boolean);
    state.padConnected[e.gamepad.index] = true;
    document.dispatchEvent(new CustomEvent('arcade:padconnected', { detail: { index: e.gamepad.index, id: e.gamepad.id } }));
  });
  window.addEventListener('gamepaddisconnected', e => {
    state.padConnected[e.gamepad.index] = false;
    document.dispatchEvent(new CustomEvent('arcade:paddisconnected', { detail: { index: e.gamepad.index, id: e.gamepad.id } }));
  });

  window.addEventListener('keydown', e => {
    if (!state.keysDown.has(e.code)) state.keysJustDown.add(e.code);
    state.keysDown.add(e.code);
    // Prevent page scroll from arrows/space while playing
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', e => state.keysDown.delete(e.code));

  window.addEventListener('mousemove', e => { state.mouse.x = e.clientX; state.mouse.y = e.clientY; });
  window.addEventListener('mousedown', () => { state.mouse.down = true; state.mouse.justPressed = true; });
  window.addEventListener('mouseup', () => { state.mouse.down = false; state.mouse.justReleased = true; });

  function applyDeadzone(v) {
    return Math.abs(v) < state.deadzone ? 0 : (Math.abs(v) - state.deadzone) / (1 - state.deadzone);
  }

  function padDown(i, idx) {
    const gp = state.pads[i];
    return !!(gp && gp.buttons[idx] && gp.buttons[idx].pressed);
  }
  function padJustPressed(i, idx) {
    const now = padDown(i, idx);
    const key = `${i}:${idx}`;
    const was = state.justPressedCache[key] || false;
    return now && !was;
  }
  function updateJustPressedCache() {
    for (let i = 0; i < 2; i++) {
      const gp = state.pads[i];
      if (!gp) continue;
      for (let b = 0; b < gp.buttons.length; b++) state.justPressedCache[`${i}:${b}`] = gp.buttons[b].pressed;
    }
  }

  function anyPad(bindingKey, matcher) {
    for (let i = 0; i < 2; i++) {
      if (!state.padConnected[i]) continue;
      for (const idx of state.bindings[bindingKey].pad) {
        if (padJustPressed(i, idx)) { if (!matcher || matcher(i)) return { pad: i, button: idx }; }
      }
    }
    return null;
  }

  function keyDown(codes) { return codes.some(c => state.keysDown.has(c)); }
  function keyJust(codes) { return codes.some(c => state.keysJustDown.has(c)); }

  const Input = {
    state,

    refreshPads() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      state.pads = Array.from(pads).filter(Boolean);
      for (let i = 0; i < 2; i++) if (pads[i]) state.padConnected[i] = true;
    },

    setDeadzone(v) { state.deadzone = Math.min(0.2, Math.max(0.15, v)); },
    setBindings(b) { Object.assign(state.bindings, b); },

    // Call ONCE per rAF tick. Returns normalized frame state for a virtual player.
    // playerSlot: 0 = primary, 1 = secondary. Keyboard/mouse always feed slot 0.
    poll(playerSlot = 0) {
      this.refreshPads();

      let moveX = 0, moveY = 0;
      let jump = false, jumpJust = false, action = false, actionJust = false;
      let confirmJust = false, pauseJust = false;
      let activePadIndex = null;

      // Keyboard + mouse -> slot 0
      if (playerSlot === 0) {
        if (keyDown(['ArrowLeft', 'KeyA'])) moveX -= 1;
        if (keyDown(['ArrowRight', 'KeyD'])) moveX += 1;
        if (keyDown(['ArrowUp', 'KeyW'])) moveY -= 1;
        if (keyDown(['ArrowDown', 'KeyS'])) moveY += 1;
        jump = keyDown(state.bindings.jump.keys);
        jumpJust = keyJust(state.bindings.jump.keys);
        action = keyDown(state.bindings.action.keys);
        actionJust = keyJust(state.bindings.action.keys);
        confirmJust = keyJust(state.bindings.confirm.keys);
        pauseJust = keyJust(state.bindings.pause.keys);
      }

      // Gamepad: which slot owns which pad? Pad0->slot0, Pad1->slot1 (or both -> their slots)
      for (let i = 0; i < 2; i++) {
        if (!state.padConnected[i]) continue;
        const gp = state.pads.find(p => p.index === i);
        if (!gp) continue;
        // Left stick
        const lx = applyDeadzone(gp.axes[0] || 0);
        const ly = applyDeadzone(gp.axes[1] || 0);
        // Prefer d-pad for 2D movement
        let dx = 0, dy = 0;
        if (padDown(i, 14)) dx = -1; if (padDown(i, 15)) dx = 1;
        if (padDown(i, 12)) dy = -1; if (padDown(i, 13)) dy = 1;
        const gx = dx !== 0 ? dx : lx;
        const gy = dy !== 0 ? dy : ly;

        const slot = Math.min(i, 1);
        if (slot === playerSlot) {
          if (Math.abs(gx) > Math.abs(moveX)) moveX = gx;
          if (Math.abs(gy) > Math.abs(moveY)) moveY = gy;
          activePadIndex = i;
          for (const idx of state.bindings.jump.pad) if (padDown(i, idx)) jump = true;
          for (const idx of state.bindings.jump.pad) if (padJustPressed(i, idx)) jumpJust = true;
          for (const idx of state.bindings.action.pad) if (padDown(i, idx)) action = true;
          for (const idx of state.bindings.action.pad) if (padJustPressed(i, idx)) actionJust = true;
          for (const idx of state.bindings.confirm.pad) if (padJustPressed(i, idx)) confirmJust = true;
          for (const idx of state.bindings.pause.pad) if (padJustPressed(i, idx)) pauseJust = true;
        }
      }

      const frame = {
        moveX: Math.max(-1, Math.min(1, moveX)),
        moveY: Math.max(-1, Math.min(1, moveY)),
        jump, jumpJustPressed: jumpJust,
        action, actionJustPressed: actionJust,
        confirmJustPressed: confirmJust,
        pauseJustPressed: pauseJust,
        mouse: { x: state.mouse.x, y: state.mouse.y, down: state.mouse.down, justPressed: state.mouse.justPressed, justReleased: state.mouse.justReleased },
        activePadIndex,
        anyPadCount: state.padConnected.filter(Boolean).length,
      };

      // Clear one-shot flags
      state.keysJustDown.clear();
      state.mouse.justPressed = false;
      state.mouse.justReleased = false;
      updateJustPressedCache();

      return frame;
    },

    // Raw "did ANY input happen" — used for menus / disconnect resume
    anyJustPressed(frame) {
      return frame.confirmJustPressed || frame.jumpJustPressed || frame.actionJustPressed ||
             frame.pauseJustPressed || frame.mouse.justPressed;
    },
  };

  window.Input = Input;
})();
