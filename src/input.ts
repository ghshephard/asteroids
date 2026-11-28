export interface InputHandlers {
  onPause: () => void;
  onMute: () => void;
  onGesture: () => void;
}

export type Control = 'left' | 'right' | 'thrust' | 'fire' | 'hyper';

export class Input {
  left = false;
  right = false;
  thrust = false;
  fire = false;
  hyper = false;
  private firePressed = false;
  private hyperPressed = false;

  constructor(private handlers: InputHandlers) {
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => this.releaseAll());
  }

  /** True once per fire press: like the arcade, holding fire does not autofire. */
  consumeFire(): boolean {
    const p = this.firePressed;
    this.firePressed = false;
    return p;
  }

  consumeHyper(): boolean {
    const p = this.hyperPressed;
    this.hyperPressed = false;
    return p;
  }

  releaseAll(): void {
    this.left = this.right = this.thrust = this.fire = this.hyper = false;
  }

  private set(control: Control, down: boolean): void {
    if (down && control === 'fire' && !this.fire) this.firePressed = true;
    if (down && control === 'hyper' && !this.hyper) this.hyperPressed = true;
    this[control] = down;
  }

  private key(e: KeyboardEvent, down: boolean): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.set('left', down);
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.set('right', down);
        break;
      case 'ArrowUp':
      case 'KeyW':
        this.set('thrust', down);
        break;
      case 'Space':
      case 'Enter':
        this.set('fire', down);
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'ArrowDown':
      case 'KeyS':
      case 'KeyH':
        this.set('hyper', down);
        break;
      case 'KeyP':
      case 'Escape':
        if (down && !e.repeat) this.handlers.onPause();
        break;
      case 'KeyM':
        if (down && !e.repeat) this.handlers.onMute();
        break;
      default:
        return;
    }
    e.preventDefault();
    if (down) this.handlers.onGesture();
  }

  /** Wires an on-screen button to one of the controls. */
  bindButton(el: HTMLElement, control: Control): void {
    const press = (e: PointerEvent) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('down');
      this.set(control, true);
      this.handlers.onGesture();
    };
    const release = (e: PointerEvent) => {
      e.preventDefault();
      el.classList.remove('down');
      this.set(control, false);
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
