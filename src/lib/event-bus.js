export class EventBus {
	constructor() {
		this.listeners = new Map();
		this.debug = false;
	}

	on(event, callback) {
		if (!this.listeners.has(event)) {
			this.listeners.set(event, []);
		}
		this.listeners.get(event).push(callback);

		if (this.debug) {
			console.log(`[EventBus] Registered listener for: ${event}`);
		}
	}

	off(event, callback) {
		if (!this.listeners.has(event)) return;

		const callbacks = this.listeners.get(event);
		const index = callbacks.indexOf(callback);
		if (index > -1) {
			callbacks.splice(index, 1);
		}

		if (this.debug) {
			console.log(`[EventBus] Removed listener for: ${event}`);
		}
	}

	emit(event, detail = {}) {
		if (!this.listeners.has(event)) {
			if (this.debug) {
				console.log(`[EventBus] No listeners for: ${event}`);
			}
			return;
		}

		const callbacks = this.listeners.get(event);
		if (this.debug) {
			console.log(`[EventBus] Emitting: ${event}`, detail);
		}

		callbacks.forEach(callback => {
			try {
				callback(detail);
			} catch (error) {
				console.error(`[EventBus] Error in handler for ${event}:`, error);
			}
		});
	}

	once(event, callback) {
		const wrapper = (detail) => {
			callback(detail);
			this.off(event, wrapper);
		};
		this.on(event, wrapper);
	}

	clear() {
		this.listeners.clear();
	}
}

export const eventBus = new EventBus();
