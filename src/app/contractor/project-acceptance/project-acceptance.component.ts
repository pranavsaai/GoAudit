import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonAlert } from '@ionic/angular/standalone';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProjectService, Project } from '../../shared/services/project.service';
import { NotificationService } from '../../shared/services/notification.service';
import { Observable, catchError, of, switchMap, firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, documentTextOutline, chatbubblesOutline, sendOutline } from 'ionicons/icons';
import { AuthService } from '../../shared/services/auth.service';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-project-acceptance',
  templateUrl: './project-acceptance.component.html',
  styleUrls: ['./project-acceptance.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, ReactiveFormsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonAlert]
})
export class ProjectAcceptanceComponent {
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private toastController = inject(ToastController);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private authService = inject(AuthService);

  projects$: Observable<Project[]> = this.projectService.getProjects().pipe(
    switchMap(projects => {
      const contractorId = this.authService.getCurrentUser()?.id;
      return of(projects.filter(p => p.contractorId === contractorId));
    }),
    catchError(error => {
      this.showErrorToast('Failed to load projects');
      return of([]);
    })
  );
  proposalForm: FormGroup = this.fb.group({
    cost: [0, [Validators.required, Validators.min(100), Validators.max(1000000)]],
    timeline: ['', [Validators.required, Validators.pattern(/^\d+\s*(days|weeks|months)$/i)]],
    projectId: [''] // Add projectId to form for submission
  });
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/contractor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Acceptance', route: '/contractor/project-acceptance', icon: 'document-text-outline', color: '#ff9800' },
    { title: 'Communication', route: '/contractor/communication', icon: 'chatbubbles-outline', color: '#4caf50' },
    { title: 'Payments', route: '/contractor/payments', icon: 'cash-outline', color: '#ff5722' },
    { title: 'Progress Updates', route: '/contractor/progress-updates', icon: 'send-outline', color: '#2196f3' }
  ];
  notificationCount: number = 3;
  isAlertOpen = false;
  alertButtons = [
    {
      text: 'Cancel',
      role: 'cancel',
      handler: () => { this.isAlertOpen = false; }
    },
    {
      text: 'Confirm',
      handler: () => {
        this.submitProposalConfirmed();
        this.isAlertOpen = false;
      }
    }
  ];

  constructor() {
    addIcons({ hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, documentTextOutline, chatbubblesOutline, sendOutline });
  }

  submitProposalConfirmed() {
    if (this.proposalForm.valid) {
      const projectId = this.proposalForm.get('projectId')?.value || '';
      const proposal = { id: crypto.randomUUID(), projectId, ...this.proposalForm.value };
      console.log('Proposal submitted:', proposal);
      this.notificationService.sendNotification({
        message: `Proposal submitted for ${projectId}`,
        recipient: 'auditor',
        sender: 'contractor',
        type: 'message'
      }).subscribe();
      this.showToast('Proposal submitted successfully!', 'success');
      this.proposalForm.reset();
    }
  }

  async submitProposal(projectId: string) {
    this.proposalForm.patchValue({ projectId });
    this.isAlertOpen = true;
  }

  async acceptProject(projectId: string) {
    const project = await this.projectService.getProject(projectId).toPromise();
    if (project) {
      project.status = 'active';
      this.projectService.updateProject(project).subscribe({
        next: () => {
          const auditorId = project.auditorId;
          if (auditorId) {
            this.notificationService.sendNotification({
              message: `Project ${project.name} accepted by contractor`,
              recipient: 'auditor',
              sender: 'contractor',
              type: 'task',
              projectId: projectId,
              auditorId: auditorId
            }).subscribe();
          }
          this.showToast('Project accepted successfully!', 'success');
          setTimeout(() => this.router.navigate(['/contractor/progress-updates']), 1000);
        },
        error: err => this.showErrorToast('Failed to update project status')
      });
    } else {
      this.showErrorToast('Project not found!');
    }
  }

  async rejectProject(projectId: string) {
    const project = await firstValueFrom(this.projectService.getProject(projectId));
    console.log('Rejecting project:', project);
    if (project && project.contractorId && project.status !== 'active') {
      this.projectService.deleteProject(projectId).subscribe({
        next: (success: boolean) => {
          if (success) {
            const auditorId = project.auditorId;
            if (auditorId) {
              this.notificationService.sendNotification({
                message: `Project ${project.name} rejected by contractor`,
                recipient: 'auditor',
                sender: 'contractor',
                type: 'message',
                projectId: projectId,
                auditorId: auditorId
              }).subscribe();
            }
            this.showToast('Project rejected successfully!', 'success');
            setTimeout(() => this.router.navigate(['/contractor/dashboard']), 1000);
          } else {
            this.showErrorToast('Project cannot be deleted due to an unexpected error');
          }
        },
        error: err => this.showErrorToast(`Failed to delete project: ${err.message}`)
      });
    } else {
      this.showErrorToast('Project cannot be rejected or already accepted!');
    }
  }

  async navigateToPage(route: string, title: string) {
    this.router.navigate([route]).then(async () => {
      const toast = await this.toastController.create({
        message: `Navigated to ${title}!`,
        duration: 2000,
        color: 'success'
      });
      toast.present();
    });
  }

  async openNotifications() {
    this.router.navigate(['/contractor/notifications']).then(async () => {
      const toast = await this.toastController.create({
        message: 'Navigated to notifications!',
        duration: 2000,
        color: 'success'
      });
      toast.present();
    });
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color
    });
    await toast.present();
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