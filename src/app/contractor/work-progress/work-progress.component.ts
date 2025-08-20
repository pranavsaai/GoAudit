import { Component, inject } from '@angular/core';
import { 
  IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, 
  IonCardContent, IonButton, IonList, IonItem, IonLabel, IonMenu, IonMenuButton, 
  IonButtons, IonMenuToggle, IonIcon, IonSelect, IonSelectOption, ToastController 
} from '@ionic/angular/standalone';
import { hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, sendOutline, alertCircleOutline } from 'ionicons/icons';
import { ProjectService, Project, Task, Issue } from '../../shared/services/project.service';
import { NotificationService, Notification } from '../../shared/services/notification.service';
import { Observable, catchError, map, of, firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface ProjectWithTasksAndNotifications {
  project: Project;
  tasks: Task[];
  notifications: Notification[];
}

interface ProjectWithIssuesAndNotifications {
  project: Project;
  issues: Issue[];
  notifications: Notification[];
}

@Component({
  selector: 'app-work-progress',
  templateUrl: './work-progress.component.html',
  styleUrls: ['./work-progress.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    IonIcon, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader,
    IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonMenu,
    IonMenuButton, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, CommonModule,
    FormsModule
  ]
})
export class WorkProgressComponent {
  private projectService = inject(ProjectService);
  private toastController = inject(ToastController);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  projectsWithTasksAndNotifications$: Observable<ProjectWithTasksAndNotifications[]> = this.projectService.getProjects().pipe(
    map(projects => {
      const contractorId = this.projectService.getCurrentUser()?.id;
      if (!contractorId) return [];
      return projects
        .filter(p => p.contractorId === contractorId && (p.status === 'accepted' || p.status === 'active'))
        .map(project => ({
          project,
          tasks: (project.tasks || []).filter(t => t.assignedTo === 'contractor' && t.projectId === project.id),
          notifications: []
        }));
    }),
    catchError(error => {
      this.showErrorToast('Failed to load projects');
      return of([]);
    })
  );

  projectsWithIssuesAndNotifications$: Observable<ProjectWithIssuesAndNotifications[]> = this.projectService.getProjects().pipe(
    map(projects => {
      const contractorId = this.projectService.getCurrentUser()?.id;
      if (!contractorId) return [];
      return projects
        .filter(p => p.contractorId === contractorId && (p.status === 'accepted' || p.status === 'active'))
        .map(project => ({
          project,
          issues: (project.issues || []).filter(i => i.assignedTo === 'contractor' && i.projectId === project.id),
          notifications: []
        }));
    }),
    catchError(error => {
      this.showErrorToast('Failed to load issues');
      return of([]);
    })
  );

  notifications$: Observable<Notification[]> = this.notificationService.getNotifications('contractor').pipe(
    map(notifications => notifications.filter(n => (n.type === 'task' || n.type === 'issue') && n.contractorId === this.projectService.getCurrentUser()?.id))
  );

  notificationCount: number = 0;
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/contractor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Acceptance', route: '/contractor/project-acceptance', icon: 'document-text-outline', color: '#ff9800' },
    { title: 'Communication', route: '/contractor/communication', icon: 'chatbubbles-outline', color: '#4caf50' },
    { title: 'Payments', route: '/contractor/payments', icon: 'cash-outline', color: '#ff5722' },
    { title: 'Work Progress', route: '/contractor/work-progress', icon: 'send-outline', color: '#2196f3' }
  ];

  constructor() {
    addIcons({ hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, sendOutline, alertCircleOutline });

    // Combine projects, tasks, and notifications
    this.notifications$.subscribe(notifications => {
      this.projectsWithTasksAndNotifications$ = this.projectService.getProjects().pipe(
        map(projects => {
          const contractorId = this.projectService.getCurrentUser()?.id;
          if (!contractorId) return [];
          return projects
            .filter(p => p.contractorId === contractorId && (p.status === 'accepted' || p.status === 'active'))
            .map(project => ({
              project,
              tasks: (project.tasks || []).filter(t => t.assignedTo === 'contractor' && t.projectId === project.id),
              notifications: notifications.filter(n => n.projectId === project.id && n.type === 'task' && n.contractorId === contractorId)
            }))
            .filter(p => p.tasks.length > 0 || p.notifications.length > 0);
        }),
        catchError(error => {
          this.showErrorToast('Failed to load projects');
          return of([]);
        })
      );

      this.projectsWithIssuesAndNotifications$ = this.projectService.getProjects().pipe(
        map(projects => {
          const contractorId = this.projectService.getCurrentUser()?.id;
          if (!contractorId) return [];
          return projects
            .filter(p => p.contractorId === contractorId && (p.status === 'accepted' || p.status === 'active'))
            .map(project => ({
              project,
              issues: (project.issues || []).filter(i => i.assignedTo === 'contractor' && i.projectId === project.id),
              notifications: notifications.filter(n => n.projectId === project.id && n.type === 'issue' && n.contractorId === contractorId)
            }))
            .filter(p => p.issues.length > 0 || p.notifications.length > 0);
        }),
        catchError(error => {
          this.showErrorToast('Failed to load issues');
          return of([]);
        })
      );
    });

    this.notificationService.getUnreadCount('contractor').subscribe(count => {
      this.notificationCount = count;
    });
  }

  async updateTaskStatus(taskId: string, status: 'pending' | 'in-progress' | 'completed', projectId: string) {
    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    if (project) {
      const task = (project.tasks || []).find(t => t.id === taskId);
      if (task) {
        task.status = status;
        this.projectService.updateTask(project.id, task).subscribe({
          next: async () => {
            this.projectService.checkMilestoneCompletion(project.id);
            this.showToast(`Task "${task.description}" marked as ${status === 'completed' ? 'Completed' : status}!`, 'success');
            if (status === 'completed') {
              await this.sendTaskUpdate(taskId, project.id);
            }
          },
          error: async (error: any) => {
            this.showErrorToast('Failed to update task status');
          }
        });
      }
    }
  }

  async updateIssueStatus(issueId: string, status: 'open' | 'resolved', projectId: string) {
    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    if (project) {
      const issue = (project.issues || []).find(i => i.id === issueId);
      if (issue) {
        issue.status = status;
        this.projectService.updateIssue(issue).subscribe({
          next: async () => {
            this.showToast(`Issue "${issue.description}" marked as ${status === 'resolved' ? 'Resolved' : status}!`, 'success');
            if (status === 'resolved') {
              await this.sendIssueUpdate(issueId, project.id);
            }
          },
          error: async (error: any) => {
            this.showErrorToast('Failed to update issue status');
          }
        });
      }
    }
  }

  async sendTaskUpdate(taskId: string, projectId: string) {
    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    if (project) {
      const task = (project.tasks || []).find(t => t.id === taskId);
      if (task && task.status === 'completed' && project.auditorId) {
        this.notificationService.sendNotification({
          message: `Task "${task.description}" completed by contractor for project "${project.name}".`,
          recipient: 'auditor',
          sender: 'contractor',
          type: 'task',
          projectId: projectId,
          taskId: taskId,
          auditorId: project.auditorId
        }).subscribe();
        this.showToast('Task update sent to auditor!', 'success');
      }
    }
  }

  async sendIssueUpdate(issueId: string, projectId: string) {
    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    if (project) {
      const issue = (project.issues || []).find(i => i.id === issueId);
      if (issue && issue.status === 'resolved' && project.auditorId) {
        this.notificationService.sendNotification({
          message: `Issue "${issue.description}" resolved by contractor for project "${project.name}".`,
          recipient: 'auditor',
          sender: 'contractor',
          type: 'issue',
          projectId: projectId,
          issueId: issueId,
          auditorId: project.auditorId
        }).subscribe();
        this.showToast('Issue update sent to auditor!', 'success');
      }
    }
  }

  async navigateToPage(route: string, title: string) {
    this.router.navigate([route]).then(async () => {
      this.showToast(`Navigated to ${title}!`, 'success');
    });
  }

  async openNotifications() {
    this.router.navigate(['/contractor/notifications']).then(async () => {
      this.showToast('Navigated to notifications!', 'success');
    });
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastController.create({ message, duration: 2000, color });
    await toast.present();
  }

  private async showErrorToast(message: string) {
    const toast = await this.toastController.create({ message, duration: 3000, color: 'danger' });
    await toast.present();
  }
}