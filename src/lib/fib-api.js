export class FibApiClient {
	constructor() {
		this.clientId = '9NYy9WxhUhNtISqa4hGS45fnDsTSoXIp33ZuAsnc';
		this.baseUrl = null;
	}

	async getCurrentSemester() {
		const url = `https://api.fib.upc.edu/v2/quadrimestres/actual-horaris/?client_id=${this.clientId}`;
		
		try {
			const response = await fetch(url, {
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json'
				}
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}
			
			const data = await response.json();
			this.baseUrl = data.url.substring(0, data.url.length - 1); // Remove trailing slash
			return this.baseUrl;
		} catch (error) {
			console.error('Error fetching current semester:', error);
			// Fallback to default semester
			this.baseUrl = "https://api.fib.upc.edu/v2/quadrimestres/2024Q1";
			return this.baseUrl;
		}
	}

	async getSubjects() {
		if (!this.baseUrl) {
			await this.getCurrentSemester();
		}
		
		const url = `${this.baseUrl}/assignatures/?client_id=${this.clientId}`;
		
		try {
			const response = await fetch(url, {
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json'
				}
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}
			
			const data = await response.json();
			return data.results;
		} catch (error) {
			console.error('Error fetching subjects:', error);
			return [];
		}
	}

	async getSubjectData(subjectCode) {
		if (!this.baseUrl) {
			await this.getCurrentSemester();
		}
		
		const url = `${this.baseUrl}/classes/?codi_assig=${subjectCode}&client_id=${this.clientId}`;
		
		try {
			const response = await fetch(url, {
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json'
				}
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}
			
			return await response.json();
		} catch (error) {
			console.error(`Error fetching subject data for ${subjectCode}:`, error);
			return null;
		}
	}

	async getCapacity() {
		const url = `https://api.fib.upc.edu/v2/assignatures/places/?client_id=${this.clientId}`;
		
		try {
			const response = await fetch(url, {
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json'
				}
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}
			
			return await response.json();
		} catch (error) {
			console.error('Error fetching capacity data:', error);
			return null;
		}
	}
}

export const fibApi = new FibApiClient();