import { AfterViewInit, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle } from '@ionic/angular/standalone';
import { ProjectService, Project, Task, Issue, Contractor } from '../../shared/services/project.service';
import { NotificationService, Notification } from '../../shared/services/notification.service';
import { AnalyticsService, AnalyticsData } from '../../shared/services/analytics.service';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from 'src/app/shared/services/auth.service';
import { addIcons } from 'ionicons';
import { Chart } from 'chart.js/auto';
import { 
  documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, folderOutline, 
  eyeOutline, analyticsOutline, alertCircleOutline, moonOutline, chatbubblesOutline, peopleOutline, 
  locationOutline, sendOutline, homeOutline, linkOutline, warningOutline, checkmarkOutline, logOutOutline 
} from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-audit-dashboard',
  templateUrl: './auditor-dashboard.component.html',
  styleUrls: ['./auditor-dashboard.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, NgxChartsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle]
})
export class AuditDashboardComponent implements AfterViewInit {
  private projectService = inject(ProjectService);
  private notificationService = inject(NotificationService);
  private analyticsService = inject(AnalyticsService);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastController = inject(ToastController);
  private chart: Chart | undefined;
  @ViewChild('projectStatusChart') chartCanvas!: ElementRef<HTMLCanvasElement>;
  username = this.authService.getUsername();
  currentDateTime = new Date('2025-07-10T14:44:00+05:30'); // Updated to current time: 02:44 PM IST, July 10, 2025

  projects$: Observable<Project[]> = this.projectService.getAssignedProjects().pipe(
    map(projects => projects.filter(p => p.auditorId === this.authService.getCurrentUser()?.id))
  );
  notifications$: Observable<Notification[]> = this.getUserNotifications().pipe(
    map(notifications => notifications.filter(n => n.auditorId === this.authService.getCurrentUser()?.id))
  );
  taskAlerts$: Observable<Notification[]> = this.notifications$.pipe(
    map(notifications => notifications.filter(n => (n.type === 'task' || n.type === 'issue' || n.type === 'message') && !n.read && n.auditorId === this.authService.getCurrentUser()?.id))
  );
  chartData$: Observable<{ name: string; value: number }[]> = this.projects$.pipe(
    map((projects: Project[]) => {
      const currentUserId = this.authService.getCurrentUser()?.id;
      const auditorProjects = projects.filter((p: Project) => p.auditorId === currentUserId);
      const activeCount = auditorProjects.filter((p: Project) => p.status === 'active').length;
      const acceptedCount = auditorProjects.filter((p: Project) => p.status === 'accepted').length;
      const pendingCount = auditorProjects.filter((p: Project) => p.status === 'pending').length;
      return [
        { name: 'Active', value: activeCount },
        { name: 'Accepted', value: acceptedCount },
        { name: 'Pending', value: pendingCount }
      ].filter(item => item.value > 0);
    })
  );


  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/auditor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Audit Monitoring', route: '/auditor/audit-monitoring', icon: 'eye-outline', color: '#10dc60' },
    { title: 'Communication', route: '/auditor/communication', icon: 'chatbubbles-outline', color: '#ffce00' },
    { title: 'Contractor Management', route: '/auditor/contractor-management', icon: 'people-outline', color: '#f04141' },
    { title: 'Project Review', route: '/auditor/project-review', icon: 'document-text-outline', color: '#7044ff' },
    { title: 'Site Visit', route: '/auditor/site-visit', icon: 'location-outline', color: '#2dd36f' },
    { title: 'Submission', route: '/auditor/submission', icon: 'send-outline', color: '#eb445a' }
  ];

  constructor() {
    addIcons({ 
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, folderOutline, 
      eyeOutline, analyticsOutline, alertCircleOutline, checkmarkOutline, linkOutline, peopleOutline, 
      locationOutline, moonOutline, chatbubblesOutline, sendOutline, homeOutline, warningOutline, logOutOutline 
    });
    this.refreshNotifications();
    this.checkProjectUpdates();
  }
  ngAfterViewInit() {
    this.chartData$.subscribe({
      next: (data) => {
        if (this.chart) {
          this.chart.destroy();
        }
        this.chart = new Chart(this.chartCanvas.nativeElement, {
          type: 'doughnut',
          data: {
            labels: data.map(item => item.name),
            datasets: [{
              data: data.map(item => item.value),
              backgroundColor: ['#10b981', '#f59e0b', '#3b82f6'],
              borderColor: ['#ffffff', '#ffffff', '#ffffff'],
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  color: '#1f2937',
                  font: {
                    size: 14
                  }
                }
              },
              tooltip: {
                backgroundColor: '#1f2937',
                titleColor: '#ffffff',
                bodyColor: '#ffffff'
              }
            },
            cutout: '40%'
          }
        });
      },
      error: async () => {
        const toast = await this.toastController.create({
          message: 'Failed to load project status chart.',
          duration: 2000,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

  async navigateToProjectReview(projectId?: string) {
    const route = projectId ? ['/auditor/project-review', { id: projectId }] : ['/auditor/project-review'];
    await this.router.navigate(route);
    const toast = await this.toastController.create({
      message: `Navigated to Project Review${projectId ? ' for ' + projectId : ''}!`,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async navigateToPage(route: string, title: string) {
    await this.router.navigate([route]);
    const toast = await this.toastController.create({
      message: `Navigated to ${title}!`,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async handleNotification(notification: Notification) {
    if (notification.type === 'new-project' || notification.type === 'issue' || notification.type === 'task' || notification.type === 'message') {
      await this.router.navigate(['/auditor/project-review', { id: notification.projectId }]);
      const toast = await this.toastController.create({
        message: `Reviewing ${notification.type}: ${notification.message}`,
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    }
  }

  async canAssignToContractor(projectId: string | undefined): Promise<boolean> {
    if (!projectId) return false;
    const projects = await firstValueFrom(this.projects$);
    const project = projects.find((p: Project) => p.id === projectId);
    return !!project?.contractorId && project.status !== 'completed';
  }

  async getIssueId(notification: Notification): Promise<string | undefined> {
    if (notification.type !== 'issue' || !notification.projectId) return undefined;
    const projects = await firstValueFrom(this.projects$);
    const project = projects.find((p: Project) => p.id === notification.projectId);
    return project?.issues?.find((i: Issue) => i.source === 'client' && !i.assignedTo)?.id;
  }

  async getTaskId(notification: Notification): Promise<string | undefined> {
    if (notification.type !== 'task' || !notification.projectId) return undefined;
    const projects = await firstValueFrom(this.projects$);
    const project = projects.find((p: Project) => p.id === notification.projectId);
    return project?.tasks?.find((t: Task) => !t.assignedTo)?.id;
  }

  async assignIssueToContractor(projectId: string, issueId: string | undefined) {
    if (!issueId || !projectId) return;
    const project = await firstValueFrom(this.projectService.getProject(projectId));
    if (!project?.contractorId) {
      const toast = await this.toastController.create({
        message: 'Cannot assign: No contractor assigned to this project.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
      return;
    }
    await firstValueFrom(this.projectService.assignIssueToContractor(projectId, issueId));
    const updatedProject = await firstValueFrom(this.projectService.getProject(projectId));
    const updatedIssue = updatedProject?.issues?.find((i: Issue) => i.id === issueId);
    const contractors = await firstValueFrom(this.projectService.getContractors());
    const contractor = contractors.find((c: Contractor) => c.id === project.contractorId);
    if (updatedProject && updatedIssue && updatedIssue.assignedTo === 'contractor') {
      const toast = await this.toastController.create({
        message: `Issue assigned to ${contractor?.name || 'Contractor'}!`,
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.notificationService.sendNotification({
        message: `New issue "${updatedIssue.description}" assigned to you by ${contractor?.name || 'Auditor'} for project ${updatedProject.name}.`,
        recipient: 'contractor',
        sender: 'auditor',
        type: 'issue',
        projectId: projectId,
        issueId: issueId
      }).subscribe();
    } else {
      console.error('Assignment failed: Issue not updated in project.');
      const toast = await this.toastController.create({
        message: 'Assignment failed. Please try again.',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
    }
  }

  async assignTaskToContractor(projectId: string, taskId: string | undefined) {
    if (!taskId || !projectId) return;
    const project = await firstValueFrom(this.projectService.getProject(projectId));
    if (!project?.contractorId) {
      const toast = await this.toastController.create({
        message: 'Cannot assign: No contractor assigned to this project.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
      return;
    }
    await firstValueFrom(this.projectService.assignTaskToContractor(projectId, taskId));
    const updatedProject = await firstValueFrom(this.projectService.getProject(projectId));
    const updatedTask = updatedProject?.tasks?.find((t: Task) => t.id === taskId);
    const contractors = await firstValueFrom(this.projectService.getContractors());
    const contractor = contractors.find((c: Contractor) => c.id === project.contractorId);
    if (updatedProject && updatedTask && updatedTask.assignedTo === 'contractor') {
      const toast = await this.toastController.create({
        message: `Task assigned to ${contractor?.name || 'Contractor'}!`,
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.notificationService.sendNotification({
        message: `New task "${updatedTask.description}" assigned to you by ${contractor?.name || 'Auditor'} for project ${updatedProject.name}.`,
        recipient: 'contractor',
        sender: 'auditor',
        type: 'task',
        projectId: projectId,
        taskId: taskId
      }).subscribe();
    } else {
      console.error('Assignment failed: Task not updated in project.');
      const toast = await this.toastController.create({
        message: 'Assignment failed. Please try again.',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
    }
  }

  async onAssignIssue(notification: Notification) {
    const canAssign = await this.canAssignToContractor(notification.projectId);
    if (canAssign) {
      const issueId = await this.getIssueId(notification);
      if (issueId) await this.assignIssueToContractor(notification.projectId!, issueId);
    } else {
      const toast = await this.toastController.create({
        message: 'Cannot assign: No contractor assigned to this project or project completed.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async onAssignTask(notification: Notification) {
    const canAssign = await this.canAssignToContractor(notification.projectId);
    if (canAssign) {
      const taskId = await this.getTaskId(notification);
      if (taskId) await this.assignTaskToContractor(notification.projectId!, taskId);
    } else {
      const toast = await this.toastController.create({
        message: 'Cannot assign: No contractor assigned to this project or project completed.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async markAsRead(notificationId: string) {
    await firstValueFrom(this.notificationService.markAsRead(notificationId));
    const toast = await this.toastController.create({
      message: 'Notification marked as read!',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  private async checkProjectUpdates() {
    this.projects$.subscribe(async projects => {
      const updatedProjects = await firstValueFrom(this.projectService.getAssignedProjects());
      if (JSON.stringify(projects) !== JSON.stringify(updatedProjects.filter(p => p.auditorId === this.authService.getCurrentUser()?.id))) {
        this.refreshNotifications();
        this.notificationService.syncNotificationsWithProjects(updatedProjects); // Force sync
      }
    });
  }

  private getUserNotifications(): Observable<Notification[]> {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser && currentUser.id) {
      return this.notificationService.getNotifications('auditor').pipe(
        map(notifications => notifications.filter(n => n.auditorId === currentUser.id))
      );
    }
    return this.notificationService.getNotifications('auditor');
  }

  private refreshNotifications() {
    this.getUserNotifications().subscribe(notifications => {
      console.log('Auditor notifications refreshed:', notifications);
    });
  }

  async logout() {
    this.authService.logout();
    await this.router.navigate(['/auth/login']);
  }
}