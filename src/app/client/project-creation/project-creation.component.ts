import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle } from '@ionic/angular/standalone';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ProjectService, Project } from '../../shared/services/project.service';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, addOutline, homeOutline, eyeOutline, cashOutline, starOutline, listOutline, fileTrayFullOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface CustomField {
  name: string;
  label: string;
  type: string;
  placeholder: string;
}

@Component({
  selector: 'app-project-creation',
  templateUrl: './project-creation.component.html',
  styleUrls: ['./project-creation.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, ReactiveFormsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle]
})
export class ProjectCreationComponent {
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private toastController = inject(ToastController);
  private router = inject(Router);

  projectForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(1)]],
    scope: ['', Validators.required],
    budget: [0, [Validators.required, Validators.min(1)]],
    timeline: ['', [Validators.required, Validators.pattern(/^\d{4}-\d{2}-\d{2}\s*to\s*\d{4}-\d{2}-\d{2}$/)]],
    location: ['', Validators.required],
    customFields: this.fb.array([]) // Dynamic array for custom fields
  });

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

  additionalFields: CustomField[] = []; // Array to track custom fields in the template

  constructor() {
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, addOutline, homeOutline, eyeOutline, cashOutline,
      starOutline, listOutline, fileTrayFullOutline
    });
  }

  get customFieldsArray(): FormArray {
    return this.projectForm.get('customFields') as FormArray;
  }

  addCustomField() {
    const newFieldName = `customField${this.customFieldsArray.length + 1}`;
    const newField: CustomField = {
      name: newFieldName,
      label: `Custom Field ${this.customFieldsArray.length + 1}`,
      type: 'text',
      placeholder: `Enter ${newFieldName}`
    };
    this.customFieldsArray.push(this.fb.control('', Validators.required));
    this.additionalFields.push(newField);
  }

  async createProject() {
    if (this.projectForm.valid) {
      const project: Project = {
        ...this.projectForm.value,
        id: crypto.randomUUID(),
        status: 'pending',
        createdDate: new Date().toISOString().split('T')[0]
      };
      try {
        const createdProject = await firstValueFrom(this.projectService.createProject(project));
        const toast = await this.toastController.create({
          message: `Project "${createdProject.name}" created successfully!`,
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        await this.router.navigate(['/client/project-overview'], { state: { projectId: createdProject.id } });
      } catch (error) {
        console.error('Error creating project:', error);
        const toast = await this.toastController.create({
          message: 'Failed to create project. Please try again!',
          duration: 2000,
          color: 'danger'
        });
        await toast.present();
      }
    } else {
      const toast = await this.toastController.create({
        message: 'Please fill all required fields correctly!',
        duration: 2000,
        color: 'warning'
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