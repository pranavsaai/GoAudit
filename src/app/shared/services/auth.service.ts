import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, Observable, of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';

export interface User {
  id: string;
  role: string;
  username?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private userRole: string | null = null;
  private username: string | null = null;
  private apiUrl = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient, private router: Router) {
    this.userRole = localStorage.getItem('userRole');
    this.username = localStorage.getItem('username');
  }

  login(username: string, password: string, role: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { username, password, role });
  }

  getCurrentUser(): User | null {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded: any = jwtDecode(token);
        return { id: decoded.id, role: decoded.role, username: decoded.username };
      } catch (error) {
        console.error('Error decoding token:', error);
        return null;
      }
    }
    return null;
  }

  getAuditors(): Observable<User[]> {
    // Replace with actual API call to fetch users with role 'auditor'
    return this.http.get<User[]>(`${this.apiUrl}/users?role=auditor`).pipe(
      catchError(err => {
        console.error('Error fetching auditors:', err);
        // Mock data as fallback
        return of([
          { id: 'a1', role: 'auditor', username: 'Auditor One' },
          { id: 'a2', role: 'auditor', username: 'Auditor Two' }
        ]);
      })
    );
  }

  signup(username: string, password: string, role: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup`, { username, password, role });
  }

  setUser(username: string, role: string): void {
    this.username = username;
    this.userRole = role;
    localStorage.setItem('username', username);
    localStorage.setItem('userRole', role);
  }

  getUsername(): string | null {
    return this.username || localStorage.getItem('username');
  }

  getUserRole(): string | null {
    return this.userRole || localStorage.getItem('userRole');
  }

  setToken(token: string): void {
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  clearAuth(): void {
    this.userRole = null;
    this.username = null;
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    localStorage.removeItem('token');
  }

  handleSignupSuccess(): void {
    this.router.navigate(['/login']);
  }

  logout(): void {
    this.clearAuth();
    this.router.navigate(['/auth/login']);
  }
}