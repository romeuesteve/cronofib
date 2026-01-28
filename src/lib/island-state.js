import { eventBus } from './event-bus.js';
import { URLStateManager, UserPreferences } from './utils.js';

export class IslandState {
	constructor() {
		this.selectedSubjects = {};
		this.capacityData = {};
		this.schedules = [];
		this.currentScheduleIndex = 0;
		this.preferences = {
			sameGroup: UserPreferences.load('sameGroup', true),
			showCapacity: UserPreferences.load('showCapacity', true),
			deactivateFullGroups: UserPreferences.load('deactivateFullGroups', true),
			deadHours: UserPreferences.load('deadHours', 0),
			freeDays: UserPreferences.load('freeDays', 0)
		};
		this.subjectDataCache = {};
	}

	getSelectedSubjects() {
		return this.selectedSubjects;
	}

	getSelectedGroups(subject) {
		return Object.keys(this.selectedSubjects[subject] || {});
	}

	isGroupSelected(subject, group) {
		return !!this.selectedSubjects[subject]?.[group];
	}

	getSchedule(index = this.currentScheduleIndex) {
		return this.schedules[index] || {};
	}

	getCurrentScheduleIndex() {
		return this.currentScheduleIndex;
	}

	getTotalSchedules() {
		return this.schedules.length;
	}

	getPreference(key) {
		return this.preferences[key];
	}

	getCapacity(subject, group) {
		return this.capacityData[subject]?.[group] || null;
	}

	setGroupSelection(subject, group, selected) {
		if (selected) {
			if (!this.selectedSubjects[subject]) {
				this.selectedSubjects[subject] = {};
			}
			this.selectedSubjects[subject][group] = true;
		} else {
			delete this.selectedSubjects[subject][group];
			if (Object.keys(this.selectedSubjects[subject]).length === 0) {
				delete this.selectedSubjects[subject];
			}
		}
		this.updateURLState();
	}

	removeSubject(subject) {
		delete this.selectedSubjects[subject];
		this.updateURLState();
	}

	setCurrentScheduleIndex(index) {
		this.currentScheduleIndex = index;
	}

	setPreference(key, value) {
		this.preferences[key] = value;
		UserPreferences.save(key, value);
	}

	setCapacityData(capacity) {
		this.capacityData = capacity;
	}

	updateSubjectCapacity(subject, group, capacity) {
		if (!this.capacityData[subject]) {
			this.capacityData[subject] = {};
		}
		this.capacityData[subject][group] = capacity;
	}

	cacheSubjectData(subject, data) {
		this.subjectDataCache[subject] = data;
	}

	getSubjectData(subject) {
		return this.subjectDataCache[subject] || null;
	}

	updateURLState() {
		const options = {
			sameGroup: this.preferences.sameGroup,
			showCapacity: this.preferences.showCapacity
		};
		URLStateManager.saveToURL(this.selectedSubjects, options);
	}

	async loadFromURL(initializeSubjects) {
		try {
			const { selectedSubjects: urlSubjects, options: urlOptions } = URLStateManager.loadFromURL();

			if (Object.keys(urlSubjects).length > 0) {
				for (const subject of Object.keys(urlSubjects)) {
					const subjectData = await initializeSubjects(subject, urlSubjects[subject]);
					if (subjectData) {
						this.selectedSubjects[subject] = urlSubjects[subject];
					}
				}
			}

			if (urlOptions.sameGroup !== undefined) {
				this.preferences.sameGroup = urlOptions.sameGroup;
			}
			if (urlOptions.showCapacity !== undefined) {
				this.preferences.showCapacity = urlOptions.showCapacity;
			}
		} catch (error) {
			console.error('Error loading from URL:', error);
		}
	}
}

export const islandState = new IslandState();
