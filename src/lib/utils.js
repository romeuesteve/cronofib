export function generateSubjectColor(subjectCode) {
	// Calculate hash value
	let hash = 5382;
	for (let i = 0; i < subjectCode.length; ++i) {
		hash = ((hash << 5) + hash) + subjectCode.charCodeAt(i);
	}

	// Use the hash value to generate HSL values
	const h = (hash % 360);       // Hue value between 0 and 360
	const s = 70;                 // Saturation fixed at 70%
	const l = 50 + (hash % 3) * 10;   // Lightness varies between 50, 60 and 70

	return `hsl(${h}, ${s}%, ${l}%)`;
}

export function shouldUseBlackText(backgroundColor) {
	// Simple luminance calculation
	const hslMatch = backgroundColor.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
	if (hslMatch) {
		const l = parseInt(hslMatch[3]); // Lightness percentage
		return l > 50;
	}
	
	// Fallback for hex colors
	const hexMatch = backgroundColor.match(/#([A-Fa-f0-9]{6})/);
	if (hexMatch) {
		const hex = hexMatch[1];
		const r = parseInt(hex.substr(0, 2), 16);
		const g = parseInt(hex.substr(2, 2), 16);
		const b = parseInt(hex.substr(4, 2), 16);
		
		// Calculate luminance
		const luminance = 0.213 * r + 0.715 * g + 0.072 * b;
		return luminance > 127;
	}
	
	return true; // Default to black text
}

export function generateEmptySchedule() {
	const hours = [];
	for (let hour = 8; hour <= 20; hour++) {
		hours.push(`${hour}-${hour + 1}h`);
	}
	return hours;
}

export function parseSubjectGroups(subjectData) {
	const groups = subjectData.results.reduce((acc, item) => {
		const num = Number(item.grup);
		const key = Math.floor(num / 10) * 10;
		if (!acc[key]) acc[key] = new Set();
		acc[key].add(item.grup);
		return acc;
	}, {});

	return Object.values(groups).map(set => Array.from(set).sort((a, b) => Number(a) - Number(b)));
}

export function parseSubjectHours(subjectData, group) {
	return subjectData.results
		.filter(item => item.grup === group)
		.reduce((hours, item) => {
			const dia_setmana = item.dia_setmana;
			const inici = parseInt(item.inici.split(':')[0]);
			if (!hours[dia_setmana]) hours[dia_setmana] = new Set();
			for (let i = 0; i < item.durada; i++) {
				hours[dia_setmana].add(inici + i);
			}
			return hours;
		}, {});
}

export function parseSubjectCapacity(capacityData, subject, group) {
	const result = capacityData.results.find(item =>
		item.assig === subject && item.grup === group
	);
	
	if (!result) return null;
	
	return {
		places_lliures: result.places_lliures,
		places_totals: result.places_totals
	};
}

export class URLStateManager {
	static saveToURL(selectedSubjects, options = {}) {
		if (typeof window === 'undefined') return;
		
		const params = new URLSearchParams();
		
		for (const subject of Object.keys(selectedSubjects)) {
			for (const group of Object.keys(selectedSubjects[subject])) {
				if (selectedSubjects[subject][group]) {
					params.append('a', `${encodeURIComponent(subject)}_${encodeURIComponent(group)}`);
				}
			}
		}
		
		// Add options
		if (options.sameGroup !== undefined) {
			params.append('sameGroup', options.sameGroup);
		}
		if (options.showCapacity !== undefined) {
			params.append('showCapacity', options.showCapacity);
		}
		
		const newURL = params.toString() ? `?${params.toString()}` : window.location.pathname;
		window.history.replaceState(null, '', newURL);
	}
	
	static loadFromURL() {
		if (typeof window === 'undefined') {
			return { selectedSubjects: {}, options: {} };
		}
		
		const params = new URLSearchParams(window.location.search);
		const assigGroups = params.getAll('a');
		
		const selectedSubjects = {};
		
		assigGroups.forEach(assigGroup => {
			let [subject, group] = assigGroup.split('_');
			subject = decodeURIComponent(subject);
			group = decodeURIComponent(group);
			
			if (!selectedSubjects[subject]) {
				selectedSubjects[subject] = {};
			}
			selectedSubjects[subject][group] = { selected: true };
		});
		
		const options = {
			sameGroup: params.get('sameGroup') === 'true',
			showCapacity: params.get('showCapacity') !== 'false'
		};
		
		return { selectedSubjects, options };
	}
}

export class UserPreferences {
	static save(key, value) {
		if (typeof localStorage === 'undefined') return;
		
		try {
			localStorage.setItem(`cronofib-${key}`, JSON.stringify(value));
		} catch (error) {
			console.warn('Could not save to localStorage:', error);
		}
	}
	
	static load(key, defaultValue = null) {
		if (typeof localStorage === 'undefined') {
			return defaultValue;
		}
		
		try {
			const stored = localStorage.getItem(`cronofib-${key}`);
			return stored ? JSON.parse(stored) : defaultValue;
		} catch (error) {
			console.warn('Could not load from localStorage:', error);
			return defaultValue;
		}
	}
}