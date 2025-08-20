import { Component, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { 
  IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, 
  IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, 
  IonGrid, IonRow, IonCol, IonSelect, IonSelectOption, IonMenu, 
  IonMenuButton, IonIcon, IonButtons, IonMenuToggle, ToastController, IonModal 
} from '@ionic/angular/standalone';
import { ProjectService, Project, Task, Issue } from '../../shared/services/project.service';
import { map, Observable, Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import { FormsModule } from '@angular/forms';
import { 
  chevronDownOutline, chevronForwardOutline, personOutline, menuOutline, 
  notificationsOutline, eyeOutline, send, trash, close, checkmarkCircle, warning, closeCircle, informationCircle, documentTextOutline, chatbubblesOutline, homeOutline, moonOutline, peopleOutline, locationOutline, sendOutline, paperPlaneOutline, attachOutline
} from 'ionicons/icons';
import { NotificationService, Notification } from '../../shared/services/notification.service';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface ChecklistItem {
  id: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed';
  isCustom?: boolean;
  taskId?: string;
  projectId?: string;
}

@Component({
  selector: 'app-audit-monitoring',
  templateUrl: './audit-monitoring.component.html',
  styleUrls: ['./audit-monitoring.component.scss'],
  standalone: true,
  imports: [
    IonHeader, FormsModule, IonToolbar, IonTitle, IonContent,
    IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton,
    IonItem, IonSelect, IonSelectOption,
    CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons,
    IonMenuToggle, IonList, IonLabel
]
})
export class AuditMonitoringComponent implements AfterViewInit, OnDestroy {
  selectedProject: Project | null = null;
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private notificationService = inject(NotificationService);
  projects$: Observable<Project[]> = this.projectService.getProjects();
  assignedProjects$ = this.projects$.pipe(
    map(projects => projects.filter(p => p.auditorId === this.projectService.getCurrentUser()?.id) || [])
  );
  allTasks: Task[] = []; // Global list of all tasks
  selectedTaskId: string | null = null; // Single selected task ID globally
  showTaskDropdown: { [key: string]: boolean } = {}; // Dropdown visibility per project
  issues$: Observable<Issue[]> = this.projectService.getIssues(''); // Issues per project
  isModalOpen = false;
  selectedIssue: Issue | null = null;
  projectNameMap: { [key: string]: string } = {};
  assignedProjects: Project[] = [];
  private projectsSubscription: Subscription | null = null;
  private tasksSubscription: Subscription | null = null;

  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/auditor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Audit Monitoring', route: '/auditor/audit-monitoring', icon: 'eye-outline', color: '#10dc60' },
    { title: 'Communication', route: '/auditor/communication', icon: 'chatbubbles-outline', color: '#ffce00' },
    { title: 'Contractor Management', route: '/auditor/contractor-management', icon: 'people-outline', color: '#f04141' },
    { title: 'Project Review', route: '/auditor/project-review', icon: 'document-text-outline', color: '#7044ff' },
    { title: 'Site Visit', route: '/auditor/site-visit', icon: 'location-outline', color: '#ff6600' },
    { title: 'Submission', route: '/auditor/submission', icon: 'send-outline', color: '#2dd36f' }
  ];

  constructor() {
    addIcons({
      chevronDownOutline, chevronForwardOutline, personOutline, menuOutline, 
      notificationsOutline, eyeOutline, send, trash, close, checkmarkCircle, warning, closeCircle, documentTextOutline, chatbubblesOutline, homeOutline, moonOutline, peopleOutline, locationOutline, sendOutline, paperPlaneOutline, attachOutline, informationCircle
    });
    
    this.projectsSubscription = this.assignedProjects$.subscribe(projects => {
      this.assignedProjects = projects;
      projects.forEach(p => this.projectNameMap[p.id] = p.name);
    });

    // Subscribe to all tasks globally
    this.tasksSubscription = this.projectService.getAllTasks().subscribe(tasks => {
      this.allTasks = tasks.filter((task, index, self) =>
        index === self.findIndex((t) => t.id === task.id)
      );
    });
  }

  ngAfterViewInit() {}

  ngOnDestroy() {
    if (this.projectsSubscription) {
      this.projectsSubscription.unsubscribe();
    }
    if (this.tasksSubscription) {
      this.tasksSubscription.unsubscribe();
    }
  }

  toggleTaskDropdown(projectId: string) {
    this.showTaskDropdown[projectId] = !this.showTaskDropdown[projectId];
  }

  private async canPerformAction(projectId: string): Promise<boolean> {
    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    return !!project && project.status === 'active' && !!project.contractorId;
  }

  async sendTaskToContractor(projectId: string) {
    const taskId = this.selectedTaskId;
    if (!taskId) {
      this.showToast('Please select a task to send!', 'warning');
      return;
    }

    if (!(await this.canPerformAction(projectId))) {
      this.showToast('Task cannot be sent. Project must be in active status and have a contractor assigned!', 'warning');
      return;
    }

    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    if (!project) {
      this.showToast('Project not found!', 'warning');
      return;
    }

    const task = this.allTasks.find(t => t.id === taskId);
    if (!task) {
      this.showToast('Task not found!', 'warning');
      return;
    }

    // Warn if task belongs to a different project
    if (task.projectId && task.projectId !== projectId) {
      const confirm = await this.showConfirmDialog(
        `The task "${task.description}" belongs to project "${this.projectNameMap[task.projectId] || 'Unknown'}". ` +
        `Are you sure you want to assign it to the contractor of project "${project.name}"?`
      );
      if (!confirm) return;
    }

    try {
      await firstValueFrom(this.projectService.assignTaskToContractor(projectId, taskId));
      this.showToast(`Task "${task.description}" sent successfully to contractor for project "${project.name}"!`, 'success');
      this.selectedTaskId = null;
      this.showTaskDropdown[projectId] = false;
    } catch (error) {
      console.error('Error sending task to contractor:', error);
      this.showToast('Error sending task to contractor!', 'danger');
    }
  }

  private async showConfirmDialog(message: string): Promise<boolean> {
    const alert = await this.toastController.create({
      header: 'Confirm Task Assignment',
      message,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Confirm', role: 'confirm' }
      ]
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  async assignIssueToContractor(projectId: string, issueId: string) {
    if (!(await this.canPerformAction(projectId))) {
      this.showToast('Issue cannot be assigned. Project must be in active status and have a contractor assigned!', 'warning');
      return;
    }

    const projects = await firstValueFrom(this.projectService.getProjects());
    const project = projects.find(p => p.id === projectId);
    if (!project) {
      this.showToast('Project not found!', 'warning');
      return;
    }

    try {
      await firstValueFrom(this.projectService.assignIssueToContractor(projectId, issueId));
      this.showToast(`Issue assigned to contractor successfully for ${project.name}!`, 'success');
    } catch (error) {
      console.error('Error assigning issue to contractor:', error);
      this.showToast('Error assigning issue to contractor!', 'danger');
    }
  }

  setOpen(isOpen: boolean, issue?: Issue) {
    this.isModalOpen = isOpen;
    this.selectedIssue = issue || null;
  }

  getIssuesForProject(projectId: string): Observable<Issue[]> {
    return this.projectService.getIssues(projectId);
  }

  async navigateToPage(route: string, title: string) {
    await this.router.navigate([route]).catch(error => {
      console.error('Navigation error:', error);
      this.showToast(`Failed to navigate to ${title}!`, 'danger');
    });
    const toast = await this.toastController.create({
      message: `Navigated to ${title}!`,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastController.create({ 
      message, 
      duration: 3000, 
      color,
      position: 'bottom'
    });
    await toast.present();
  }
}