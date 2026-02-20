import { PILLEvent } from '../types';

const EVENT_QUEUE_KEY = 'pill_events_queue';

class EventBus {
  private listeners: ((event: PILLEvent) => void)[] = [];

  constructor() {
    this.replayOfflineToOnline();
  }

  public subscribe(listener: (event: PILLEvent) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  public emit(event: PILLEvent) {
    this.listeners.forEach(listener => listener(event));
    this.persistEvent(event);
  }

  private persistEvent(event: PILLEvent) {
    try {
      const queue = this.getQueue();
      queue.push(event);
      localStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.error('Failed to persist event', e);
    }
  }

  private getQueue(): PILLEvent[] {
    try {
      const stored = localStorage.getItem(EVENT_QUEUE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  private replayOfflineToOnline() {
    // In a real app we would sync remaining events to backend here
    // For now we just load and dispatch locally if they were missed.
  }
}

export const pillEventBus = new EventBus();

export const emitEvent = (event: Omit<PILLEvent, 'id' | 'timestamp'>) => {
  pillEventBus.emit({
    ...event,
    id: Date.now().toString() + Math.random(),
    timestamp: Date.now(),
  });
};
