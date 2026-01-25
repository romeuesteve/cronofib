export class ScheduleGenerator {
	generateSchedules(selectedSubjects, options = {}) {
		const { sameGroup = false } = options;
		const schedules = [];
		const subjectList = Object.keys(selectedSubjects);
		const zeroGroups = [];
		
		// Separate zero groups from other groups
		for (const subject of subjectList) {
			const subjectGroups = Object.keys(selectedSubjects[subject]);
			const hasNonZeroGroup = subjectGroups.some(group => !group.endsWith('0'));
			
			if (!hasNonZeroGroup) {
				// Only zero groups available
				zeroGroups.push(...subjectGroups.map(group => ({ 
					subject, 
					group,
					data: selectedSubjects[subject][group]
				})));
			}
		}
		
		// Filter out subjects with only zero groups from main processing
		const filteredSubjects = subjectList.filter(subject => {
			const subjectGroups = Object.keys(selectedSubjects[subject]);
			return subjectGroups.some(group => !group.endsWith('0'));
		});
		
		this._generateSchedulesRecursive(filteredSubjects, zeroGroups, selectedSubjects, schedules, {}, sameGroup);
		return schedules;
	}
	
	_generateSchedulesRecursive(subjects, zeroGroups, selectedSubjects, schedules, currentSchedule, sameGroup) {
		if (zeroGroups.length === 0 && subjects.length === 0) {
			schedules.push(JSON.parse(JSON.stringify(currentSchedule)));
			return;
		}
		
		if (zeroGroups.length > 0) {
			const currentSubject = zeroGroups[0].subject;
			const subjectZeroGroups = zeroGroups.filter(g => g.subject === currentSubject);
			const remainingGroups = zeroGroups.filter(g => g.subject !== currentSubject);
			
			for (const groupData of subjectZeroGroups) {
				const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
				let overlap = false;
				
				if (groupData.data.schedule) {
					overlap = this._addGroupToSchedule(newSchedule, currentSubject, groupData.group, groupData.data.schedule);
				}
				
				if (!overlap) {
					this._generateSchedulesRecursive(subjects, remainingGroups, selectedSubjects, schedules, newSchedule, sameGroup);
				}
			}
		} else {
			const [currentSubject, ...remainingSubjects] = subjects;
			
			for (const group of Object.keys(selectedSubjects[currentSubject])) {
				if (group.endsWith('0')) continue; // Skip zero groups here
				
				const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
				let overlap = false;
				
				const groupData = selectedSubjects[currentSubject][group];
				if (groupData.schedule) {
					overlap = this._addGroupToSchedule(newSchedule, currentSubject, group, groupData.schedule, sameGroup);
				}
				
				if (!overlap) {
					this._generateSchedulesRecursive(remainingSubjects, zeroGroups, selectedSubjects, schedules, newSchedule, sameGroup);
				}
			}
		}
	}
	
	_addGroupToSchedule(schedule, subject, group, groupSchedule, sameGroup = false) {
		for (const day in groupSchedule) {
			if (!schedule[day]) schedule[day] = {};
			
			for (const hour of groupSchedule[day]) {
				if (schedule[day][hour]) {
					return true; // Overlap detected
				}
				
				// Check same group constraint
				if (sameGroup) {
					const firstDigit = group.charAt(0);
					for (const otherDay in schedule) {
						for (const otherHour in schedule[otherDay]) {
							const otherSubjectGroup = schedule[otherDay][otherHour].split(' ');
							const otherSubject = otherSubjectGroup[0];
							const otherGroup = otherSubjectGroup[1];
							
							if (otherSubject === subject && otherGroup.charAt(0) !== firstDigit) {
								return true; // Same group constraint violation
							}
						}
					}
				}
				
				schedule[day][hour] = `${subject} ${group}`;
			}
		}
		
		return false; // No overlap
	}
	
	sortSchedules(schedules, criteria = {}) {
		const { deadHoursWeight = 0, freeDaysWeight = 0 } = criteria;
		
		return schedules.sort((a, b) => {
			let result = 0;
			
			const aDeadHours = this.calculateDeadHours(a);
			const bDeadHours = this.calculateDeadHours(b);
			result += (aDeadHours - bDeadHours) * deadHoursWeight / 3.5;
			
			const aFreeDays = this.calculateFreeDays(a);
			const bFreeDays = this.calculateFreeDays(b);
			result += (aFreeDays - bFreeDays) * freeDaysWeight / 2.5;
			
			return result;
		});
	}
	
	calculateDeadHours(schedule) {
		let totalDeadHours = 0;
		
		for (let day = 1; day <= 5; day++) {
			let previousHour = null;
			
			for (let hour = 8; hour <= 20; hour++) {
				if (schedule[day] && schedule[day][hour]) {
					if (previousHour !== null && hour - previousHour > 1) {
						totalDeadHours += hour - previousHour - 1;
					}
					previousHour = hour;
				}
			}
		}
		
		return totalDeadHours;
	}
	
	calculateFreeDays(schedule) {
		let totalFreeDays = 0;
		
		for (let day = 1; day <= 5; day++) {
			let isFreeDay = true;
			
			for (let hour = 8; hour <= 20; hour++) {
				if (schedule[day] && schedule[day][hour]) {
					isFreeDay = false;
					break;
				}
			}
			
			if (isFreeDay) {
				totalFreeDays++;
			}
		}
		
		return -totalFreeDays; // Negative for sorting (more free days = better)
	}
}

export const scheduleGenerator = new ScheduleGenerator();