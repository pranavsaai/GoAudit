import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, AlertController, IonModal, IonInput, IonTextarea, IonSearchbar, IonSelect, IonSelectOption } from '@ionic/angular/standalone';
import { ProjectService, Project as ServiceProject } from '../../shared/services/project.service';
import { Payment, PaymentService } from '../../shared/services/payment.service';
import { NotificationService, Notification } from '../../shared/services/notification.service';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { Observable, catchError, of, map, BehaviorSubject, switchMap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from 'src/app/shared/services/auth.service';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, folderOutline, addOutline, analyticsOutline, alertCircleOutline, homeOutline, eyeOutline, cashOutline, starOutline, listOutline, fileTrayFullOutline, closeOutline, logOutOutline, personCircleOutline, businessOutline, calendarOutline, checkmarkCircleOutline, createOutline, trashOutline, folderOpenOutline, trendingUpOutline, timeOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface Auditor {
  id: string;
  username: string;
}

@Component({
  selector: 'app-client-dashboard',
  templateUrl: './client-dashboard.component.html',
  styleUrls: ['./client-dashboard.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    IonHeader, IonToolbar, IonTitle, FormsModule, IonContent, IonCard, IonCardHeader,
    IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel,
    IonGrid, IonRow, IonCol, NgxChartsModule, CommonModule, IonMenu,
    IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonModal,
    IonInput, IonTextarea, IonSearchbar, IonSelect, IonSelectOption
  ]
})
export class ClientDashboardComponent {
  private projectService = inject(ProjectService);
  private paymentService = inject(PaymentService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastController = inject(ToastController);
  private alertController = inject(AlertController);

  username = this.authService.getUsername();
  private projectsSubject = new BehaviorSubject<ServiceProject[]>([]);
  projects$: Observable<ServiceProject[]> = this.projectsSubject.asObservable();
  notifications$: Observable<Notification[]> = this.notificationService.getNotifications('client').pipe(
    catchError(() => {
      this.showErrorToast('Failed to load notifications');
      return of([]);
    })
  ).pipe(
    switchMap(notifications => {
      this.notificationCount = notifications.length;
      return of(notifications);
    })
  );
  chartData$: Observable<{ name: string; value: number }[]> = this.projects$.pipe(
    map(projects => {
      const statusMap = { active: 0, accepted: 0, pending: 0 };
      projects.forEach(project => {
        if (project.status === 'active') statusMap.active++;
        else if (project.status === 'accepted') statusMap.accepted++;
        else if (project.status === 'pending') statusMap.pending++;
      });
      return [
        { name: 'Active', value: statusMap.active },
        { name: 'Accepted', value: statusMap.accepted },
        { name: 'Pending', value: statusMap.pending }
      ].filter(item => item.value > 0);
    }),
    catchError(() => {
      this.showErrorToast('Failed to load chart data');
      return of([]);
    })
  );
  notificationCount: number = 0;
  isCreateProjectModalOpen = false;
  newProject: ServiceProject = { id: '', name: '', location: '', scope: '', budget: 0, timeline: '', qualityStandards: '', status: 'pending', progress: 0, documents: [], payments: [{ id: 'temp', projectId: '', amount: 0, status: 'pending', invoiceUrl: '', date: '' }], auditorId: '' };
  auditors: Auditor[] = [];
  filteredAuditors: Auditor[] = [];
  auditorSearchQuery: string = '';

  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/client/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Management', route: '/client/project-management', icon: 'document-text-outline', color: '#10dc60' },
    { title: 'Audit Monitoring', route: '/client/audit-monitoring', icon: 'eye-outline', color: '#ffce00' },
    { title: 'Payment', route: '/client/payment', icon: 'cash-outline', color: '#f04141' },
    { title: 'Profile', route: '/client/profile', icon: 'star-outline', color: '#7044ff' },
    { title: 'Project Overview', route: '/client/project-overview', icon: 'file-tray-full-outline', color: '#eb445a' }
  ];

  constructor() {
    addIcons({menuOutline,notificationsOutline,logOutOutline,folderOutline,addOutline,listOutline,trendingUpOutline,timeOutline,closeOutline,documentTextOutline,chevronForwardOutline,personOutline,analyticsOutline,alertCircleOutline,personCircleOutline,businessOutline,calendarOutline,checkmarkCircleOutline,createOutline,trashOutline,folderOpenOutline,homeOutline,eyeOutline,cashOutline,starOutline,fileTrayFullOutline});

    this.projectService.getProjects().subscribe(projects => {
      this.projectsSubject.next(projects);
    });

    this.notifications$.subscribe();
    this.loadAuditors();
  }

  private loadAuditors(): void {
    this.projectService.getLoggedInAuditors().subscribe({
      next: (auditors: Auditor[]) => {
        this.auditors = auditors;
        this.filteredAuditors = [...auditors];
      },
      error: (error: any) => {
        this.showErrorToast('Failed to load auditors');
      }
    });
  }

  filterAuditors(): void {
    this.filteredAuditors = this.auditors.filter(auditor =>
      auditor.username.toLowerCase().includes(this.auditorSearchQuery.toLowerCase())
    );
  }

  openCreateProjectModal(): void {
    this.newProject = { id: '', name: '', location: '', scope: '', budget: 0, timeline: '', qualityStandards: '', status: 'pending', progress: 0, documents: [], payments: [{ id: 'temp', projectId: '', amount: 0, status: 'pending', invoiceUrl: '', date: '' }], auditorId: '' };
    this.auditorSearchQuery = '';
    this.filterAuditors();
    this.isCreateProjectModalOpen = true;
  }

  async createProject(): Promise<void> {
    if (this.newProject.name && this.newProject.location && this.newProject.scope && this.newProject.budget && this.newProject.timeline && this.newProject.auditorId) {
      try {
        const createdProject = await this.projectService.createProject(this.newProject).toPromise();
        if (createdProject) {
          await this.notificationService.sendNotification({
            message: `New project "${createdProject.name}" created, assigned to ${this.auditors.find(a => a.id === createdProject.auditorId)?.username}`,
            recipient: 'auditor',
            sender: 'client'
          }).toPromise();
          this.isCreateProjectModalOpen = false;
          await this.showToast('Project created successfully!', 'success');
          this.projectsSubject.next([...this.projectsSubject.getValue(), createdProject]);
        }
      } catch (error) {
        await this.showErrorToast('Failed to create project');
      }
    }
  }

  cancelCreateProject(): void {
    this.isCreateProjectModalOpen = false;
    this.newProject = { id: '', name: '', location: '', scope: '', budget: 0, timeline: '', qualityStandards: '', status: 'pending', progress: 0, documents: [], payments: [{ id: 'temp', projectId: '', amount: 0, status: 'pending', invoiceUrl: '', date: '' }], auditorId: '' };
    this.auditorSearchQuery = '';
    this.filterAuditors();
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && this.newProject.documents) {
      Array.from(input.files).forEach(file => {
        const url = URL.createObjectURL(file);
        if (this.newProject.documents) {
          this.newProject.documents.push(url);
        }
      });
    }
  }

  async viewProjectDetails(projectId: string): Promise<void> {
    try {
      await this.router.navigate([`/client/project-details`, { id: projectId }]);
      await this.showToast('Navigated to project details!', 'success');
    } catch (error) {
      await this.showErrorToast('Navigation failed');
    }
  }

  async deleteProject(projectId: string): Promise<void> {
    const project = this.projectsSubject.getValue().find(p => p.id === projectId);
    if (!project) {
      await this.showErrorToast('Project not found');
      return;
    }
    if (project.status !== 'pending') {
      await this.showErrorToast('Projects can only be deleted when in "pending" status');
      return;
    }
    const alert = await this.alertController.create({
      header: 'Confirm Deletion',
      message: 'Are you sure you want to delete this project? This action cannot be undone.',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          role: 'destructive',
          handler: async () => {
            try {
              const deleted = await this.projectService.deleteProject(projectId).toPromise();
              if (deleted) {
                await this.showToast('Project deleted successfully!', 'success');
                const currentProjects = this.projectsSubject.getValue();
                this.projectsSubject.next(currentProjects.filter(p => p.id !== projectId));
                await this.notificationService.sendNotification({
                  message: `Project "${project.name}" deleted by client`,
                  recipient: 'auditor',
                  sender: 'client',
                  type: 'new-project',
                  projectId: projectId,
                  auditorId: project.auditorId
                }).toPromise();
                await this.notificationService.removeProjectNotifications(projectId).toPromise();
              } else {
                await this.showErrorToast('Project cannot be deleted');
              }
            } catch (error) {
              await this.showErrorToast('Failed to delete project');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async navigateToPage(route: string, title: string): Promise<void> {
    try {
      await this.router.navigate([route]);
      await this.showToast(`Navigated to ${title}!`, 'success');
    } catch (error) {
      await this.showErrorToast('Navigation failed');
    }
  }

  async openNotifications(): Promise<void> {
    try {
      await this.router.navigate(['/client/notifications']);
      await this.showToast('Navigated to notifications!', 'success');
    } catch (error) {
      await this.showErrorToast('Navigation failed');
    }
  }

  async viewReport(reportUrl: string | undefined): Promise<void> {
    if (!reportUrl) {
      await this.showErrorToast('No report URL available');
      return;
    }
    const toast = await this.toastController.create({
      message: 'Opening report...',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
    window.open(reportUrl, '_blank');
  }

  async viewFinalFile(fileUrl: string | undefined): Promise<void> {
    if (!fileUrl) {
      await this.showErrorToast('No final file URL available');
      return;
    }
    const toast = await this.toastController.create({
      message: 'Opening final file...',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
    window.open(fileUrl, '_blank');
  }

  getPaymentStatus(project: ServiceProject): string {
    return project.payments && project.payments.some((p: Payment) => p.status === 'released') ? 'Paid' : 'Not Paid';
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color,
      position: 'bottom'
    });
    await toast.present();
  }

  private async showErrorToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color: 'danger',
      position: 'bottom'
    });
    await toast.present();
  }

  async logout(): Promise<void> {
    this.authService.logout();
    await this.router.navigate(['/auth/login']);
  }
}