import { useState, useEffect, useRef } from 'react';
import { eventBus } from '../../lib/event-bus.js';

export default function SubjectSearch({ subjects }) {
	const [searchTerm, setSearchTerm] = useState('');
	const [dropdownVisible, setDropdownVisible] = useState(false);
	const searchInputRef = useRef(null);
	const dropdownRef = useRef(null);

	const filterSubjects = (input) => {
		setSearchTerm(input);
		if (input.length > 0) {
			setDropdownVisible(true);
		} else {
			setDropdownVisible(false);
		}
	};

	const filteredSubjects = subjects.filter(subject =>
		subject.includes(searchTerm.toUpperCase())
	);

	const selectSubject = (subject) => {
		eventBus.emit('subject:add', { subject });
		setSearchTerm('');
		setDropdownVisible(false);
	};

	const handleClickOutside = (event) => {
		if (searchInputRef.current && !searchInputRef.current.contains(event.target) &&
			dropdownRef.current && !dropdownRef.current.contains(event.target)) {
			setDropdownVisible(false);
		}
	};

	useEffect(() => {
		document.addEventListener('click', handleClickOutside);
		return () => document.removeEventListener('click', handleClickOutside);
	}, []);

	return (
		<div className="subject-search-container relative">
			<input
				ref={searchInputRef}
				type="text"
				placeholder="Busca assignatures..."
				className="search-input w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
				id="subject-search"
				autoComplete="off"
				value={searchTerm}
				onChange={(e) => filterSubjects(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === 'Enter' && filteredSubjects.length > 0) {
						selectSubject(filteredSubjects[0]);
					}
				}}
			/>

			{dropdownVisible && (
				<ul
					ref={dropdownRef}
					className="subject-dropdown absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto z-10 block"
					id="subject-dropdown"
				>
					{filteredSubjects.map(subject => (
						<li
							key={subject}
							className="subject-item px-4 py-2 hover:bg-gray-100 cursor-pointer transition-colors"
							data-subject={subject}
							onClick={() => selectSubject(subject)}
						>
							{subject}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
