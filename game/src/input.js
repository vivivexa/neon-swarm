// Keyboard and mouse state for the interceptor: WASD/arrows steer, the mouse
// aims, holding the mouse button (or Space) fires, Shift or the right mouse
// button dashes. Edge-triggered presses (dash, start, pause) are consumed by
// the game loop so one press means one action.

export class InputState {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 640;
    this.mouseY = 300;
    this.mouseDown = false;
    this.rightDown = false;
    this.dashQueued = false;
    this.startQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.anyPress = false;
    this.view = { scale: 1, offsetX: 0, offsetY: 0, width: 1280, height: 720 };
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (!event.repeat) {
        if (key === 'shift') this.dashQueued = true;
        if (key === 'enter') this.startQueued = true;
        if (key === 'p' || key === 'escape') this.pauseQueued = true;
        if (key === 'm') this.muteQueued = true;
        this.anyPress = true;
      }
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.rightDown = false;
    });
    this.canvas.addEventListener('mousemove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left - this.view.offsetX) / this.view.scale;
      this.mouseY = (event.clientY - rect.top - this.view.offsetY) / this.view.scale;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) {
        this.mouseDown = true;
        this.startQueued = true;
      }
      if (event.button === 2) {
        this.rightDown = true;
        this.dashQueued = true;
      }
      this.anyPress = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
      if (event.button === 2) this.rightDown = false;
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const length = Math.hypot(x, y);
    if (length > 0) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  firing() {
    return this.mouseDown || this.keys.has(' ');
  }

  takeDash() {
    const queued = this.dashQueued;
    this.dashQueued = false;
    return queued;
  }

  takeStart() {
    const queued = this.startQueued;
    this.startQueued = false;
    return queued;
  }

  takePause() {
    const queued = this.pauseQueued;
    this.pauseQueued = false;
    return queued;
  }

  takeMute() {
    const queued = this.muteQueued;
    this.muteQueued = false;
    return queued;
  }
}
