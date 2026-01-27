export class ScheduleGenerator {
	generateSchedules(selectedSubjects, options = {}) {
		const { sameGroup = false } = options;
		const schedules = [];
		const subjectList = Object.keys(selectedSubjects);
		
		const pureZeroSubjects = [];
		const pureNonZeroSubjects = [];
		const mixedSubjects = [];

		for (const subject of subjectList) {
			const subjectGroups = Object.keys(selectedSubjects[subject]);
			const hasZeroGroup = subjectGroups.some(group => group.endsWith('0'));
			const hasNonZeroGroup = subjectGroups.some(group => !group.endsWith('0'));

			if (hasZeroGroup && hasNonZeroGroup) {
				mixedSubjects.push({
					subject,
					zeroGroups: subjectGroups.filter(g => g.endsWith('0')),
					nonZeroGroups: subjectGroups.filter(g => !g.endsWith('0'))
				});
			} else if (hasZeroGroup) {
				pureZeroSubjects.push({
					subject,
					groups: subjectGroups.map(group => ({
						group,
						data: selectedSubjects[subject][group]
					}))
				});
			} else if (hasNonZeroGroup) {
				pureNonZeroSubjects.push({
					subject,
					groups: subjectGroups.map(group => ({
						group,
						data: selectedSubjects[subject][group]
					}))
				});
			}
		}

		const mixedSubjectGroups = [];
		for (const mixed of mixedSubjects) {
			const combinations = this._generateMixedCombinations(
				mixed.subject,
				mixed.zeroGroups,
				mixed.nonZeroGroups,
				selectedSubjects,
				sameGroup
			);
			if (combinations.length > 0) {
				mixedSubjectGroups.push(combinations);
			}
		}

		this._generateSchedulesRecursive(
			pureZeroSubjects,
			pureNonZeroSubjects,
			mixedSubjectGroups,
			schedules,
			{}
		);
		
		return schedules;
	}

	_generateMixedCombinations(subject, zeroGroups, nonZeroGroups, selectedSubjects, sameGroup) {
		const combinations = [];

		for (const zeroGroup of zeroGroups) {
			const zeroGroupDigit = zeroGroup.charAt(0);

			for (const nonZeroGroup of nonZeroGroups) {
				if (sameGroup && nonZeroGroup.charAt(0) !== zeroGroupDigit) {
					continue;
				}

				const zeroGroupData = selectedSubjects[subject][zeroGroup];
				const nonZeroGroupData = selectedSubjects[subject][nonZeroGroup];

				let hasOverlap = false;
				if (zeroGroupData.schedule && nonZeroGroupData.schedule) {
					hasOverlap = this._checkOverlap(zeroGroupData.schedule, nonZeroGroupData.schedule);
				}

				if (!hasOverlap) {
					combinations.push({
						subject,
						groups: [
							{ group: zeroGroup, data: zeroGroupData },
							{ group: nonZeroGroup, data: nonZeroGroupData }
						]
					});
				}
			}
		}

		return combinations;
	}

	_checkOverlap(schedule1, schedule2) {
		for (const day in schedule1) {
			if (schedule2[day]) {
				for (const hour of schedule1[day]) {
					if (schedule2[day].includes(hour)) {
						return true;
					}
				}
			}
		}
		return false;
	}

	_generateSchedulesRecursive(pureZeroSubjects, pureNonZeroSubjects, mixedSubjectGroups, schedules, currentSchedule) {
		const allDone = pureZeroSubjects.length === 0 && pureNonZeroSubjects.length === 0 && mixedSubjectGroups.length === 0;
		
		if (allDone) {
			schedules.push(JSON.parse(JSON.stringify(currentSchedule)));
			return;
		}

		if (pureZeroSubjects.length > 0) {
			const [currentSubject, ...remainingPureZero] = pureZeroSubjects;
			
			for (const groupData of currentSubject.groups) {
				const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
				let overlap = false;

				if (groupData.data.schedule) {
					overlap = this._addGroupToSchedule(newSchedule, currentSubject.subject, groupData.group, groupData.data.schedule);
				}

				if (!overlap) {
					this._generateSchedulesRecursive(remainingPureZero, pureNonZeroSubjects, mixedSubjectGroups, schedules, newSchedule);
				}
			}
		} else if (mixedSubjectGroups.length > 0) {
			const [currentSubjectCombos, ...remainingMixed] = mixedSubjectGroups;

			for (const combo of currentSubjectCombos) {
				const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
				let overlap = false;

				for (const groupData of combo.groups) {
					if (groupData.data.schedule) {
						overlap = this._addGroupToSchedule(newSchedule, combo.subject, groupData.group, groupData.data.schedule);
						if (overlap) break;
					}
				}

				if (!overlap) {
					this._generateSchedulesRecursive(pureZeroSubjects, pureNonZeroSubjects, remainingMixed, schedules, newSchedule);
				}
			}
		} else {
			const [currentSubject, ...remainingPureNonZero] = pureNonZeroSubjects;

			for (const groupData of currentSubject.groups) {
				const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
				let overlap = false;

				if (groupData.data.schedule) {
					overlap = this._addGroupToSchedule(newSchedule, currentSubject.subject, groupData.group, groupData.data.schedule);
				}

				if (!overlap) {
					this._generateSchedulesRecursive(pureZeroSubjects, remainingPureNonZero, mixedSubjectGroups, schedules, newSchedule);
				}
			}
		}
	}

	_addGroupToSchedule(schedule, subject, group, groupSchedule) {
		for (const day in groupSchedule) {
			if (!schedule[day]) schedule[day] = {};

			for (const hour of groupSchedule[day]) {
				if (schedule[day][hour]) {
					return true;
				}

				schedule[day][hour] = `${subject} ${group}`;
			}
		}

		return false;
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

		return -totalFreeDays;
	}
}

export const scheduleGenerator = new ScheduleGenerator();
