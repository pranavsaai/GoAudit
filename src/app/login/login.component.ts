import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { CommonModule } from '@angular/common';
import { IonContent, IonButton, IonItem, IonInput, IonIcon, IonLabel, IonText, IonSelect, IonSelectOption } from '@ionic/angular/standalone';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { addIcons } from 'ionicons';
import { personOutline, lockClosedOutline, shieldOutline, logInOutline } from 'ionicons/icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonContent, CommonModule, ReactiveFormsModule, RouterLink, IonButton, IonItem, IonInput, IonIcon, IonText, IonSelect, IonSelectOption],
  animations: [
    trigger('fadeIn', [
      state('void', style({ opacity: 0 })),
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-in', style({ opacity: 1 }))
      ])
    ])
  ]
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  errorMessage: string | null = null;
  state = 'active';

  constructor() {
    addIcons({ personOutline, lockClosedOutline, shieldOutline, logInOutline });
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required],
      role: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.state = 'active';
  }

  async onLogin() {
    if (this.loginForm.valid) {
      const { username, password, role } = this.loginForm.value;
      try {
        const response: any = await this.authService.login(username, password, role).toPromise();
        if (response && response.token) {
          this.authService.setToken(response.token);
          this.authService.setUser(username, role);
          const currentUser = this.authService.getCurrentUser();
          console.log('Logged in user:', currentUser); // Debug log
          const redirectRoute = this.getRedirectRoute(role);
          await this.router.navigate([redirectRoute]);
          this.errorMessage = null; // Clear error on success
        } else {
          this.errorMessage = 'Invalid credentials or server error.';
        }
      } catch (error) {
        this.errorMessage = this.handleError(error) || 'Login failed. Please try again.';
        console.error('Login error:', error); // Debug log
      }
    }
  }

  private getRedirectRoute(role: string): string {
    switch (role.toLowerCase()) {
      case 'client': return '/client/dashboard';
      case 'auditor': return '/auditor/dashboard';
      case 'contractor': return '/contractor/dashboard';
      default: return '/login';
    }
  }

  private handleError(error: unknown): string | null {
    if (error instanceof Error) {
      return (error as any).message || null;
    }
    if (error && typeof error === 'object' && 'error' in error) {
      return (error as { error: { message?: string } }).error?.message || null;
    }
    return null;
  }
}