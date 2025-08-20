import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, IonSelect, IonSelectOption, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle } from '@ionic/angular/standalone';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProjectService, Project } from '../../shared/services/project.service';
import { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, starOutline, homeOutline, eyeOutline, cashOutline, documentTextOutline as documentIcon, addOutline, listOutline, fileTrayFullOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, IonSelect, IonSelectOption, ReactiveFormsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle]
})
export class ProfileComponent {
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private toastController = inject(ToastController);
  private router = inject(Router); // Added Router for navigation

  profileForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    organization: ['']
  });

  projects$: Observable<Project[]> = this.projectService.getProjects();
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/client/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Management', route: '/client/project-management', icon: 'document-text-outline', color: '#10dc60' },
    { title: 'Audit Monitoring', route: '/client/audit-monitoring', icon: 'eye-outline', color: '#ffce00' },
    { title: 'Payment', route: '/client/payment', icon: 'cash-outline', color: '#f04141' },
    { title: 'Profile', route: '/client/profile', icon: 'star-outline', color: '#7044ff' },
    { title: 'Project Creation', route: '/client/project-creation', icon: 'add-outline', color: '#ff6600' },
    { title: 'Project Details', route: '/client/project-details', icon: 'list-outline', color: '#2dd36f' },
    { title: 'Project Overview', route: '/client/project-overview', icon: 'file-tray-full-outline', color: '#eb445a' }
  ];

  constructor() {
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, starOutline, homeOutline, eyeOutline, cashOutline,
      documentIcon, addOutline, listOutline, fileTrayFullOutline
    });
  }

  async submitFeedback(projectId: string, rating: number) {
    const toast = await this.toastController.create({
      message: `Feedback submitted successfully: ${rating}/5`,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async updateProfile() {
    if (this.profileForm.valid) {
      const toast = await this.toastController.create({
        message: 'Profile updated successfully!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    }
  }

  async navigateToPage(route: string, title: string) {
    try {
      await this.router.navigate([route]);
      const toast = await this.toastController.create({
        message: `Navigated to ${title}!`,
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } catch (error) {
      await this.showErrorToast('Navigation failed');
    }
  }

  private async showErrorToast(message: string) {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color: 'danger'
    });
    await toast.present();
  }
}
