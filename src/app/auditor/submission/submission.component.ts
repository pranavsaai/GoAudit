import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonSelect, IonSelectOption, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonTextarea, AlertController } from '@ionic/angular/standalone';
import { ProjectService, Project } from '../../shared/services/project.service';
import { Observable, timer, firstValueFrom } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, sendOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, locationOutline } from 'ionicons/icons';
import { NotificationService } from '../../shared/services/notification.service';
import { AuthService } from '../../shared/services/auth.service';
import { map } from 'rxjs/operators';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-submission',
  templateUrl: './submission.component.html',
  styleUrls: ['./submission.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonSelect, IonSelectOption, CommonModule, FormsModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonTextarea]
})
export class SubmissionComponent {
  private projectService = inject(ProjectService);
  private toastController = inject(ToastController);
  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private alertController = inject(AlertController);
  username: string = this.authService.getUsername() || 'Auditor';
  activeProjects$: Observable<Project[]> = this.projectService.getAssignedProjects().pipe(
    map(projects => projects.filter(p => p.status === 'active'))
  );
  selectedRating: string | null = null;
  reportContent: string = '';
  unreadCount$: Observable<number> = this.notificationService.getUnreadCount('auditor');
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/auditor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Audit Monitoring', route: '/auditor/audit-monitoring', icon: 'monitor-outline', color: '#10dc60' },
    { title: 'Communication', route: '/auditor/communication', icon: 'chatbubbles-outline', color: '#ffce00' },
    { title: 'Contractor Management', route: '/auditor/contractor-management', icon: 'people-outline', color: '#f04141' },
    { title: 'Project Review', route: '/auditor/project-review', icon: 'document-text-outline', color: '#7044ff' },
    { title: 'Site Visit', route: '/auditor/site-visit', icon: 'location-outline', color: '#ff6600' },
    { title: 'Submission', route: '/auditor/submission', icon: 'send-outline', color: '#2dd36f' }
  ];

  constructor() {
    addIcons({ documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, sendOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, locationOutline });
    timer(0, 5000).subscribe(() => {
      this.activeProjects$ = this.projectService.getAssignedProjects().pipe(
        map(projects => projects.filter(p => p.status === 'active'))
      );
    });
  }

  async submitReport(projectId: string) {
    if (this.reportContent.trim()) {
      this.notificationService.sendNotification({
        message: `Report submitted for project ${projectId}: ${this.reportContent.substring(0, 50)}...`,
        recipient: 'client',
        sender: 'auditor',
        type: 'report_submission'
      }).subscribe();
      const toast = await this.toastController.create({
        message: 'Report submitted successfully!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.reportContent = '';
      setTimeout(() => this.navigateToPage('/auditor/audit-monitoring', 'Audit Monitoring'), 2000);
    } else {
      const toast = await this.toastController.create({
        message: 'Please enter report content!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async submitFeedback(projectId: string, rating: string | null) {
    if (rating) {
      this.notificationService.sendNotification({
        message: `Feedback submitted for project ${projectId}: ${rating}/5`,
        recipient: 'client',
        sender: 'auditor',
        type: 'feedback'
      }).subscribe();
      const toast = await this.toastController.create({
        message: `Feedback submitted successfully: ${rating}/5`,
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.selectedRating = null;
    } else {
      const toast = await this.toastController.create({
        message: 'Please select a rating!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async approveDocument(projectId: string, documentUrl: string, documentIndex: number) {
    const project = (await firstValueFrom(this.activeProjects$)).find(p => p.id === projectId);
    if (!project) {
      const toast = await this.toastController.create({
        message: 'Project not found!',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
      return;
    }

    this.projectService.approveDocument(projectId, documentUrl).subscribe({
      next: () => {
        this.notificationService.sendNotification({
          message: `Document approved for project ${projectId}: ${documentUrl.split('/').pop()}`,
          recipient: 'contractor',
          sender: 'auditor',
          type: 'document_approval',
          projectId: projectId,
          contractorId: project.contractorId ?? undefined,
          additionalData: { documentUrl }
        }).subscribe({
          next: async () => {
            const toast = await this.toastController.create({
              message: 'Document approved successfully!',
              duration: 2000,
              color: 'success'
            });
            await toast.present();
          },
          error: async (err) => {
            console.error('Failed to send approval notification:', err);
            const toast = await this.toastController.create({
              message: 'Failed to approve document!',
              duration: 2000,
              color: 'danger'
            });
            await toast.present();
          }
        });
      },
      error: async (err) => {
        console.error('Failed to approve document:', err);
        const toast = await this.toastController.create({
          message: 'Failed to approve document!',
          duration: 2000,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

  async rejectDocument(projectId: string, documentUrl: string, documentIndex: number) {
    const project = (await firstValueFrom(this.activeProjects$)).find(p => p.id === projectId);
    if (!project) {
      const toast = await this.toastController.create({
        message: 'Project not found!',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
      return;
    }

    const isApproved = this.isDocumentApproved(project, documentUrl);
    if (isApproved) {
      const alert = await this.alertController.create({
        header: 'Document Already Approved',
        message: 'Please enter a valid reason for rejecting this approved document.',
        inputs: [
          {
            name: 'reason',
            type: 'textarea',
            placeholder: 'Enter rejection reason'
          }
        ],
        buttons: [
          {
            text: 'Cancel',
            role: 'cancel'
          },
          {
            text: 'Submit',
            handler: async (data) => {
              const reason = data.reason?.trim();
              if (!reason) {
                const toast = await this.toastController.create({
                  message: 'Please provide a valid rejection reason!',
                  duration: 2000,
                  color: 'warning'
                });
                await toast.present();
                return false;
              }

              await this.processDocumentRejection(projectId, documentUrl, project, reason);
              return true;
            }
          }
        ]
      });
      await alert.present();
    } else {
      await this.processDocumentRejection(projectId, documentUrl, project, '');
    }
  }

  private async processDocumentRejection(projectId: string, documentUrl: string, project: Project, reason: string) {
    this.projectService.rejectDocument(projectId, documentUrl, reason).subscribe({
      next: () => {
        this.notificationService.sendNotification({
          message: `Document rejected for project ${projectId}: ${documentUrl.split('/').pop()}${reason ? ` - Reason: ${reason}` : ''}`,
          recipient: 'contractor',
          sender: 'auditor',
          type: 'document_rejection',
          projectId: projectId,
          contractorId: project.contractorId ?? undefined,
          additionalData: { documentUrl, rejectionReason: reason }
        }).subscribe({
          next: async () => {
            this.projectService.removeDocumentFromProject(projectId, documentUrl, reason).subscribe({
              next: async () => {
                const toast = await this.toastController.create({
                  message: 'Document rejected and removed successfully!',
                  duration: 2000,
                  color: 'success'
                });
                await toast.present();
              },
              error: async (err) => {
                console.error('Failed to remove document:', err);
                const toast = await this.toastController.create({
                  message: 'Failed to remove document!',
                  duration: 2000,
                  color: 'danger'
                });
                await toast.present();
              }
            });
          },
          error: async (err) => {
            console.error('Failed to send rejection notification:', err);
            const toast = await this.toastController.create({
              message: 'Failed to reject document!',
              duration: 2000,
              color: 'danger'
            });
            await toast.present();
          }
        });
      },
      error: async (err) => {
        console.error('Failed to reject document:', err);
        const toast = await this.toastController.create({
          message: 'Failed to reject document!',
          duration: 2000,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

  isDocumentApproved(project: Project, documentUrl: string): boolean {
    return project.documentApproval?.[documentUrl] === true && !project.documentRejectionReason?.[documentUrl];
  }

  async navigateToPage(route: string, title: string) {
    window.location.href = route;
    const toast = await this.toastController.create({
      message: `Navigated to ${title}!`,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }
}