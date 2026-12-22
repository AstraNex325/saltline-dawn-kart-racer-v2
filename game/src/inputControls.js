// Input controls: keyboard driving (arrows or WASD, Shift drift, Space item,
// P pit hint, Enter advance, 1-4 refits, M mute) plus mouse steering — hold
// and drag, or simply move the pointer to lean the cart across the quay.

export function createInputState() {
  return {
    accelerate: false, brake: false, steer: 0, drift: false,
    itemPressed: false, advancePressed: false, pitPressed: false,
    refitPressed: null, mutePressed: false, mouseSteer: 0, mouseDown: false,
  };
}

const KEYMAP = {
  ArrowUp: "accelerate", KeyW: "accelerate",
  ArrowDown: "brake", KeyS: "brake",
  ShiftLeft: "drift", ShiftRight: "drift",
};

export function attachInput(canvas, input) {
  const held = new Set();
  function refreshSteer() {
    const left = held.has("ArrowLeft") || held.has("KeyA");
    const right = held.has("ArrowRight") || held.has("KeyD");
    input.steer = (right ? 1 : 0) - (left ? 1 : 0) + (input.mouseDown ? input.mouseSteer : 0);
    input.steer = Math.max(-1, Math.min(1, input.steer));
  }
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    held.add(event.code);
    if (KEYMAP[event.code]) input[KEYMAP[event.code]] = true;
    if (event.code === "Space") { input.itemPressed = true; event.preventDefault(); }
    if (event.code === "Enter") input.advancePressed = true;
    if (event.code === "KeyP") input.pitPressed = true;
    if (event.code === "KeyM") input.mutePressed = true;
    if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(event.code)) {
      input.refitPressed = Number(event.code.slice(-1));
    }
    if (event.code.startsWith("Arrow")) event.preventDefault();
    refreshSteer();
  });
  window.addEventListener("keyup", (event) => {
    held.delete(event.code);
    if (KEYMAP[event.code]) input[KEYMAP[event.code]] = false;
    refreshSteer();
  });
  canvas.addEventListener("pointerdown", (event) => {
    input.mouseDown = true;
    input.accelerate = true;
    updateMouse(event);
  });
  window.addEventListener("pointerup", () => {
    input.mouseDown = false;
    if (!held.has("ArrowUp") && !held.has("KeyW")) input.accelerate = false;
    refreshSteer();
  });
  canvas.addEventListener("pointermove", updateMouse);
  function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    input.mouseSteer = Math.max(-1, Math.min(1, (x - 0.5) * 2.4));
    refreshSteer();
  }
  return input;
}

export function consumePresses(input) {
  const presses = {
    item: input.itemPressed,
    advance: input.advancePressed,
    pit: input.pitPressed,
    refit: input.refitPressed,
    mute: input.mutePressed,
  };
  input.itemPressed = false;
  input.advancePressed = false;
  input.pitPressed = false;
  input.refitPressed = null;
  input.mutePressed = false;
  return presses;
}
