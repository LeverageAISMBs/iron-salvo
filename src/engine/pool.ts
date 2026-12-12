export class ObjectPool<T extends { active: boolean }> {
  public readonly items: T[];
  private cursor = 0;

  constructor(capacity: number, factory: () => T) {
    this.items = new Array<T>(capacity);
    for (let i = 0; i < capacity; i++) {
      this.items[i] = factory();
    }
  }

  acquire(): T | null {
    const len = this.items.length;
    if (len === 0) return null;
    for (let i = 0; i < len; i++) {
      const idx = (this.cursor + i) % len;
      const item = this.items[idx];
      if (item && !item.active) {
        this.cursor = (idx + 1) % len;
        item.active = true;
        return item;
      }
    }
    // Ring overwrite oldest slot if pool is saturated (never drops critical bursts)
    const recycled = this.items[this.cursor];
    if (!recycled) return null;
    this.cursor = (this.cursor + 1) % len;
    recycled.active = true;
    return recycled;
  }

  clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item) item.active = false;
    }
    this.cursor = 0;
  }

  countActive(): number {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i]?.active) count++;
    }
    return count;
  }
}
