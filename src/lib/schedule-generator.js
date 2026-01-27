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
					})),
					bitmasks: subjectGroups.map(group => 
						this._scheduleToBitmask(selectedSubjects[subject][group].schedule)
					)
				});
			} else if (hasNonZeroGroup) {
				pureNonZeroSubjects.push({
					subject,
					groups: subjectGroups.map(group => ({
						group,
						data: selectedSubjects[subject][group]
					})),
					bitmasks: subjectGroups.map(group => 
						this._scheduleToBitmask(selectedSubjects[subject][group].schedule)
					)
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
			{},
			0n
		);
		
		return schedules;
	}

	_generateMixedCombinations(subject, zeroGroups, nonZeroGroups, selectedSubjects, sameGroup) {
		const combinations = [];

		for (const zeroGroup of zeroGroups) {
			const zeroGroupDigit = zeroGroup.charAt(0);
			const zeroGroupData = selectedSubjects[subject][zeroGroup];
			const zeroMask = this._scheduleToBitmask(zeroGroupData.schedule);

			for (const nonZeroGroup of nonZeroGroups) {
				if (sameGroup && nonZeroGroup.charAt(0) !== zeroGroupDigit) {
					continue;
				}

				const nonZeroGroupData = selectedSubjects[subject][nonZeroGroup];
				const nonZeroMask = this._scheduleToBitmask(nonZeroGroupData.schedule);

				if (!this._checkBitmaskOverlap(zeroMask, nonZeroMask)) {
					combinations.push({
						subject,
						groups: [
							{ group: zeroGroup, data: zeroGroupData, mask: zeroMask },
							{ group: nonZeroGroup, data: nonZeroGroupData, mask: nonZeroMask }
						]
					});
				}
			}
		}

		return combinations;
	}

	_scheduleToBitmask(schedule) {
		if (!schedule) return 0n;
		
		let mask = 0n;
		for (const day in schedule) {
			const dayNum = parseInt(day) - 1;
			const dayOffset = dayNum * 13;
			
			for (const hour of schedule[day]) {
				const hourOffset = hour - 8;
				const bitPosition = dayOffset + hourOffset;
				mask |= (1n << BigInt(bitPosition));
			}
		}
		return mask;
	}

	_checkBitmaskOverlap(mask1, mask2) {
		return (mask1 & mask2) !== 0n;
	}

	_checkOverlap(schedule1, schedule2) {
		return this._checkBitmaskOverlap(
			this._scheduleToBitmask(schedule1),
			this._scheduleToBitmask(schedule2)
		);
	}

	_cloneSchedule(schedule) {
		const cloned = {};
		for (const day in schedule) {
			cloned[day] = { ...schedule[day] };
		}
		return cloned;
	}

	_generateSchedulesRecursive(pureZeroSubjects, pureNonZeroSubjects, mixedSubjectGroups, schedules, currentSchedule, currentMask) {
		const allDone = pureZeroSubjects.length === 0 && pureNonZeroSubjects.length === 0 && mixedSubjectGroups.length === 0;
		
		if (allDone) {
			schedules.push(this._cloneSchedule(currentSchedule));
			return;
		}

		if (pureZeroSubjects.length > 0) {
			const [currentSubject, ...remainingPureZero] = pureZeroSubjects;
			
			for (let i = 0; i < currentSubject.groups.length; i++) {
				const groupData = currentSubject.groups[i];
				const groupMask = currentSubject.bitmasks[i];

				if (!this._checkBitmaskOverlap(currentMask, groupMask)) {
					const newSchedule = this._cloneSchedule(currentSchedule);
					const newMask = currentMask | groupMask;
					
					if (groupData.data.schedule) {
						this._addGroupToSchedule(newSchedule, currentSubject.subject, groupData.group, groupData.data.schedule);
					}

					this._generateSchedulesRecursive(remainingPureZero, pureNonZeroSubjects, mixedSubjectGroups, schedules, newSchedule, newMask);
				}
			}
		} else if (mixedSubjectGroups.length > 0) {
			const [currentSubjectCombos, ...remainingMixed] = mixedSubjectGroups;

			for (const combo of currentSubjectCombos) {
				const comboMask = combo.groups[0].mask | combo.groups[1].mask;

				if (!this._checkBitmaskOverlap(currentMask, comboMask)) {
					const newSchedule = this._cloneSchedule(currentSchedule);
					const newMask = currentMask | comboMask;
					let overlap = false;

					for (const groupData of combo.groups) {
						if (groupData.data.schedule) {
							overlap = this._addGroupToSchedule(newSchedule, combo.subject, groupData.group, groupData.data.schedule);
							if (overlap) break;
						}
					}

					if (!overlap) {
						this._generateSchedulesRecursive(pureZeroSubjects, pureNonZeroSubjects, remainingMixed, schedules, newSchedule, newMask);
					}
				}
			}
		} else {
			const [currentSubject, ...remainingPureNonZero] = pureNonZeroSubjects;

			for (let i = 0; i < currentSubject.groups.length; i++) {
				const groupData = currentSubject.groups[i];
				const groupMask = currentSubject.bitmasks[i];

				if (!this._checkBitmaskOverlap(currentMask, groupMask)) {
					const newSchedule = this._cloneSchedule(currentSchedule);
					const newMask = currentMask | groupMask;
					
					if (groupData.data.schedule) {
						this._addGroupToSchedule(newSchedule, currentSubject.subject, groupData.group, groupData.data.schedule);
					}

					this._generateSchedulesRecursive(pureZeroSubjects, remainingPureNonZero, mixedSubjectGroups, schedules, newSchedule, newMask);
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
