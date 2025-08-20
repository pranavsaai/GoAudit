import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, IonInput, IonProgressBar, IonTextarea } from '@ionic/angular/standalone';
import { ProjectService, Project, Task, Issue } from '../../shared/services/project.service';
import { Observable, BehaviorSubject } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { addIcons } from 'ionicons';
import { ReactiveFormsModule } from '@angular/forms';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, homeOutline, eyeOutline, cashOutline, starOutline, addOutline, listOutline, fileTrayFullOutline, trashOutline, notificationsOutline as notificationsIcon } from 'ionicons/icons';
import { FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { NotificationService } from '../../shared/services/notification.service';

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
  selector: 'app-project-management',
  templateUrl: './project-management.component.html',
  styleUrls: ['./project-management.component.scss'],
  standalone: true,
  imports: [IonProgressBar, IonHeader, IonToolbar, IonTitle, ReactiveFormsModule, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, IonTextarea]
})
export class ProjectManagementComponent {
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private toastController = inject(ToastController);
  private router = inject(Router);
  private notificationService = inject(NotificationService);
  private projectsSubject = new BehaviorSubject<Project[]>([]);
  projects$: Observable<Project[]> = this.projectsSubject.asObservable();
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/client/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Management', route: '/client/project-management', icon: 'document-text-outline', color: '#10dc60' },
    { title: 'Audit Monitoring', route: '/client/audit-monitoring', icon: 'eye-outline', color: '#ffce00' },
    { title: 'Payment', route: '/client/payment', icon: 'cash-outline', color: '#f04141' },
    { title: 'Profile', route: '/client/profile', icon: 'star-outline', color: '#7044ff' },
    { title: 'Project Creation', route: '/client/project-creation', icon: 'add-outline', color: '#ffce00' },
    { title: 'Project Details', route: '/client/project-details', icon: 'list-outline', color: '#2dd36f' },
    { title: 'Project Overview', route: '/client/project-overview', icon: 'file-tray-full-outline', color: '#eb445a' },
    { title: 'Notifications', route: '/client/notifications', icon: 'notifications-outline', color: '#2dd36f' }
  ];
  loggedInAuditors: Auditor[] = [];
  selectedProjectId: string | null = null;
  selectedProject: Project | null = null;
  
  auditorFormControl = new FormControl<string | null>(null, Validators.required);
  updateForm: FormGroup = this.fb.group({
    auditorId: this.auditorFormControl
  });
  
  taskForm: FormGroup = this.fb.group({
    description: ['', [Validators.required]]
  });
  issueForm: FormGroup = this.fb.group({
    description: ['', [Validators.required]],
    severity: ['low']
  });

  showTaskForm = false;
  showIssueForm = false;

  constructor() {
    this.loadProjects();
    this.loadLoggedInAuditors();
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, homeOutline, eyeOutline, cashOutline,
      starOutline, addOutline, listOutline, fileTrayFullOutline, trashOutline, notificationsIcon
    });
  }

  private async loadProjects() {
    this.projectService.getProjects().subscribe(projects => {
      this.projectsSubject.next(projects);
      if (this.selectedProjectId && projects.length > 0) {
        this.selectedProject = projects.find(p => p.id === this.selectedProjectId) || projects[0];
        if (this.selectedProject) {
          this.auditorFormControl.setValue(this.selectedProject.auditorId || null);
          this.updateAuditorFormState();
          this.taskForm.reset();
          this.issueForm.reset({ severity: 'low' });
        }
      }
      this.notificationService.syncNotificationsWithProjects();
    });
  }

  private async loadLoggedInAuditors() {
    this.loggedInAuditors = await firstValueFrom(this.projectService.getLoggedInAuditors());
  }

  selectProject(projectId: string) {
    this.selectedProjectId = projectId;
    this.selectedProject = this.projectsSubject.value.find(p => p.id === projectId) || null;
    if (this.selectedProject) {
      this.auditorFormControl.setValue(this.selectedProject.auditorId || null);
      this.updateAuditorFormState();
      this.taskForm.reset();
      this.issueForm.reset({ severity: 'low' });
      this.showTaskForm = false;
      this.showIssueForm = false;
    }
  }

  private updateAuditorFormState() {
    if (this.selectedProject?.status === 'active') {
      this.auditorFormControl.disable();
    } else {
      this.auditorFormControl.enable();
    }
  }

  getProgress(): number {
  if (!this.selectedProject) return 0;

  const totalTasks = this.selectedProject.tasks?.length || 0;
  const totalIssues = this.selectedProject.issues?.length || 0;

  // No tasks or issues, return 0%
  if (totalTasks === 0 && totalIssues === 0) return 0;

  // Get task counts
  const pendingTasks = this.selectedProject.tasks?.filter(t => t.status === 'pending')?.length || 0;
  const inProgressTasks = this.selectedProject.tasks?.filter(t => t.status === 'in-progress')?.length || 0;
  const completedTasks = this.selectedProject.tasks?.filter(t => t.status === 'completed')?.length || 0;

  // Get issue counts
  const openIssues = this.selectedProject.issues?.filter(i => i.status === 'open')?.length || 0;
  const resolvedIssues = this.selectedProject.issues?.filter(i => i.status === 'resolved')?.length || 0;

  // Rule 1: Both tasks and issues present, all tasks completed and all issues resolved
  if (totalTasks > 0 && totalIssues > 0 && completedTasks === totalTasks && resolvedIssues === totalIssues) {
    return 100;
  }

  // Rule 2: Only tasks present, all tasks completed
  if (totalTasks > 0 && totalIssues === 0 && completedTasks === totalTasks) {
    return 100;
  }

  // Rule 3: Only issues present, all issues resolved
  if (totalTasks === 0 && totalIssues > 0 && resolvedIssues === totalIssues) {
    return 100;
  }

  // Rule 4: Only tasks present, all tasks pending
  if (totalTasks > 0 && totalIssues === 0 && pendingTasks === totalTasks) {
    return 0;
  }

  // Rule 5: Only issues present, all issues open
  if (totalTasks === 0 && totalIssues > 0 && openIssues === totalIssues) {
    return 0;
  }

  // Rule 6: Remaining cases - calculate progress based on completion ratios
  let progress = 0;

  // If we have both tasks and issues
  if (totalTasks > 0 && totalIssues > 0) {
    // Tasks contribute 50% of total progress
    const taskProgress = (completedTasks + (inProgressTasks * 0.5)) / totalTasks;
    progress += taskProgress * 50;

    // Issues contribute 50% of total progress
    const issueProgress = resolvedIssues / totalIssues;
    progress += issueProgress * 50;
  }
  // If we have only tasks
  else if (totalTasks > 0) {
    // Tasks contribute 100% of progress
    const taskProgress = (completedTasks + (inProgressTasks * 0.5)) / totalTasks;
    progress = taskProgress * 100;
  }
  // If we have only issues
  else if (totalIssues > 0) {
    // Issues contribute 100% of progress
    const issueProgress = resolvedIssues / totalIssues;
    progress = issueProgress * 100;
  }

  // Ensure progress is between 0 and 100
  return Math.min(100, Math.max(0, Math.round(progress)));
}
  getTotalTasks(): number {
    return this.selectedProject?.tasks?.length || 0;
  }

  getCompletedTasks(): number {
    return this.selectedProject?.tasks?.filter(t => t.status === 'completed')?.length || 0;
  }

  getPendingTasks(): number {
    return this.selectedProject?.tasks?.filter(t => t.status === 'pending')?.length || 0;
  }

  getInProgressTasks(): number {
    return this.selectedProject?.tasks?.filter(t => t.status === 'in-progress')?.length || 0;
  }

  getTotalIssues(): number {
    return this.selectedProject?.issues?.length || 0;
  }

  getResolvedIssues(): number {
    return this.selectedProject?.issues?.filter(i => i.status === 'resolved' && i.completedBy === 'contractor')?.length || 0;
  }

  getOpenIssues(): number {
    return this.selectedProject?.issues?.filter(i => i.status === 'open')?.length || 0;
  }

  async updateAuditor() {
    if (this.updateForm.valid && this.selectedProjectId && this.selectedProject) {
      if (this.selectedProject.status === 'active') {
        const toast = await this.toastController.create({
          message: 'Auditor cannot be changed when project status is active!',
          duration: 2000,
          color: 'warning'
        });
        await toast.present();
        return;
      }
      const oldAuditorId = this.selectedProject.auditorId;
      this.selectedProject.auditorId = this.auditorFormControl.value === null ? undefined : this.auditorFormControl.value;
      this.selectedProject.auditorChanged = this.selectedProject.auditorId !== oldAuditorId;
      await firstValueFrom(this.projectService.updateProject(this.selectedProject));
      const toast = await this.toastController.create({
        message: 'Auditor updated successfully!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      if (this.selectedProject.auditorId && this.selectedProject.auditorChanged) {
        await firstValueFrom(this.notificationService.sendNotification({
          message: `You have been assigned to project "${this.selectedProject.name}".`,
          recipient: 'auditor',
          sender: 'system',
          type: 'assignment',
          projectId: this.selectedProjectId,
          auditorId: this.selectedProject.auditorId
        }));
      }
      this.loadProjects();
    } else {
      const toast = await this.toastController.create({
        message: 'Please select an auditor!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  toggleTaskForm() {
    this.showTaskForm = !this.showTaskForm;
    if (this.showTaskForm) {
      this.showIssueForm = false;
      this.taskForm.reset();
    }
  }

  async submitTask() {
    if (this.taskForm.valid && this.selectedProjectId && this.selectedProject && this.selectedProject.auditorId) {
      if (this.selectedProject.status === 'pending') {
        const toast = await this.toastController.create({
          message: 'Task cannot be submitted until the auditor accepts the project!',
          duration: 2000,
          color: 'warning'
        });
        await toast.present();
        return;
      }
      const newTask: Task = { 
        id: crypto.randomUUID(), 
        description: this.taskForm.value.description, 
        status: 'pending',
        deadline: new Date().toISOString()
      };
      await firstValueFrom(this.projectService.updateTask(this.selectedProjectId, newTask));
      await firstValueFrom(this.notificationService.sendNotification({
        message: `New task "${newTask.description}" proposed by client for project ${this.selectedProject.name}.`,
        recipient: 'auditor',
        sender: 'client',
        type: 'task',
        projectId: this.selectedProjectId,
        taskId: newTask.id,
        auditorId: this.selectedProject.auditorId
      }));
      const toast = await this.toastController.create({
        message: 'Task proposed successfully! Notification sent to auditor.',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.taskForm.reset();
      this.showTaskForm = false;
      this.loadProjects();
    } else if (!this.selectedProject?.auditorId) {
      const toast = await this.toastController.create({
        message: 'Please assign an auditor before proposing a task!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    } else {
      const toast = await this.toastController.create({
        message: 'Please provide a task description!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  toggleIssueForm() {
    this.showIssueForm = !this.showIssueForm;
    if (this.showIssueForm) {
      this.showTaskForm = false;
      this.issueForm.reset({ severity: 'low' });
    }
  }

  async submitIssue() {
    if (this.issueForm.valid && this.selectedProjectId && this.selectedProject && this.selectedProject.auditorId) {
      if (this.selectedProject.status !== 'accepted' && this.selectedProject.status !== 'active') {
        const toast = await this.toastController.create({
          message: 'Issue cannot be submitted until the auditor accepts the project!',
          duration: 2000,
          color: 'warning'
        });
        await toast.present();
        return;
      }
      const newIssue: Issue = {
        id: crypto.randomUUID(),
        description: this.issueForm.value.description,
        status: 'open',
        severity: this.issueForm.value.severity,
        source: 'client',
        response: undefined,
        evidence: [],
        assignedTo: 'auditor'
      };
      await firstValueFrom(this.projectService.flagIssue(this.selectedProjectId, newIssue));
      await firstValueFrom(this.notificationService.sendNotification({
        message: `New issue "${newIssue.description}" proposed by client for project ${this.selectedProject.name}.`,
        recipient: 'auditor',
        sender: 'client',
        type: 'issue',
        projectId: this.selectedProjectId,
        issueId: newIssue.id,
        auditorId: this.selectedProject.auditorId
      }));
      const toast = await this.toastController.create({
        message: 'Issue proposed successfully! Notification sent to auditor.',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.issueForm.reset({ severity: 'low' });
      this.showIssueForm = false;
      this.loadProjects();
    } else if (!this.selectedProject?.auditorId) {
      const toast = await this.toastController.create({
        message: 'Please assign an auditor before proposing an issue!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    } else {
      const toast = await this.toastController.create({
        message: 'Please provide an issue description!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async deleteTask(taskId: string) {
    if (this.selectedProjectId && this.selectedProject) {
      this.selectedProject.tasks = this.selectedProject.tasks?.filter(t => t.id !== taskId) || [];
      await firstValueFrom(this.projectService.updateProject(this.selectedProject));
      await firstValueFrom(this.notificationService.removeNotification({
        type: 'task',
        projectId: this.selectedProjectId,
        taskId: taskId
      }));
      this.loadProjects();
    } else {
      const toast = await this.toastController.create({
        message: 'Failed to delete task.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async deleteIssue(issueId: string) {
    if (this.selectedProjectId && this.selectedProject) {
      this.selectedProject.issues = this.selectedProject.issues?.filter(i => i.id !== issueId) || [];
      await firstValueFrom(this.projectService.updateProject(this.selectedProject));
      await firstValueFrom(this.notificationService.removeNotification({
        type: 'issue',
        projectId: this.selectedProjectId,
        issueId: issueId
      }));
      this.loadProjects();
    } else {
      const toast = await this.toastController.create({
        message: 'Failed to delete issue.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async deleteProject(projectId: string) {
    if (this.selectedProjectId && this.selectedProject && this.selectedProject.id === projectId) {
      await firstValueFrom(this.projectService.deleteProject(projectId));
      await firstValueFrom(this.notificationService.removeProjectNotifications(projectId));
      this.notificationService.sendNotification({
        message: `Project "${this.selectedProject.name}" deleted by client.`,
        recipient: 'auditor',
        sender: 'client',
        type: 'new-project',
        projectId: projectId
      }).subscribe();
      const toast = await this.toastController.create({
        message: 'Project deleted successfully! Notifications cleared from auditor.',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.loadProjects();
      this.selectedProjectId = null;
      this.selectedProject = null;
    } else {
      const toast = await this.toastController.create({
        message: 'Failed to delete project.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  getAuditorName(auditorId: string | undefined): string {
    const auditor = this.loggedInAuditors.find(a => a.id === auditorId);
    return auditor ? auditor.username : 'None';
  }

  getAvailableAuditors(currentAuditorId?: string): Auditor[] {
    return this.loggedInAuditors.filter(a => a.id !== currentAuditorId);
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