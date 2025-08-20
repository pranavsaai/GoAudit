import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { IonContent, IonButton, IonItem, IonInput, IonIcon, IonLabel, IonText, IonSelect, IonSelectOption } from '@ionic/angular/standalone';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { addIcons } from 'ionicons';
import { personOutline, lockClosedOutline, shieldOutline, personAddOutline } from 'ionicons/icons';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss'],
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
export class SignupComponent implements OnInit {
  signupForm: FormGroup;
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  errorMessage: string | null = null;
  state = 'active';

  constructor() {
    addIcons({ personOutline, lockClosedOutline, shieldOutline, personAddOutline });
    this.signupForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
      role: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.state = 'active';
  }

  async onSignup() {
    if (this.signupForm.valid) {
      const { username, password, role } = this.signupForm.value;
      try {
        const response = await this.authService.signup(username, password, role).toPromise();
        if (response && response.success) {
          this.authService.handleSignupSuccess();
          this.errorMessage = null; // Clear error on success
        } else if (response && response.token) {
          this.authService.setToken(response.token);
          this.authService.setUser(username, role);
          await this.router.navigate(['/login']);
        } else {
          this.errorMessage = 'Signup failed. Username may already exist.';
        }
      } catch (error) {
        this.errorMessage = this.handleError(error) || 'Signup failed. Please try again.';
      }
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