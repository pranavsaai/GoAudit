import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, IonTextarea } from '@ionic/angular/standalone';
import { ProjectService, Project, Report, Issue } from '../../shared/services/project.service';
import { Observable, catchError, of } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, eyeOutline, homeOutline, cashOutline, starOutline, addOutline, listOutline, fileTrayFullOutline, downloadOutline, flagOutline, sendOutline, checkmarkOutline, closeOutline, logOutOutline, folderOutline, analyticsOutline, alertCircleOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface LocalIssue {
  description: string;
  severity: 'low' | 'medium' | 'high';
}

interface LocalState {
  newIssue: LocalIssue;
  newResponse: string;
}

@Component({
  selector: 'app-client-audit-monitoring',
  templateUrl: './client-audit-monitoring.component.html',
  styleUrls: ['./client-audit-monitoring.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, FormsModule, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonInput, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, IonTextarea]
})
export class ClientAuditMonitoringComponent {
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  projects$: Observable<Project[]> = this.projectService.getProjects().pipe(
    catchError(error => {
      this.showErrorToast('Failed to load projects');
      return of([]);
    })
  );
  private localState: Map<string, LocalState> = new Map();
  notificationCount: number = 3; // Placeholder

  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/client/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Management', route: '/client/project-management', icon: 'document-text-outline', color: '#10dc60' },
    { title: 'Audit Monitoring', route: '/client/audit-monitoring', icon: 'eye-outline', color: '#ffce00' },
    { title: 'Payment', route: '/client/payment', icon: 'cash-outline', color: '#f04141' },
    { title: 'Profile', route: '/client/profile', icon: 'star-outline', color: '#7044ff' },
    { title: 'Project Creation', route: '/client/project-creation', icon: 'add-outline', color: '#ffce00' },
    { title: 'Project Details', route: '/client/project-details', icon: 'list-outline', color: '#2dd36f' },
    { title: 'Project_mentions', route: '/client/project-overview', icon: 'file-tray-full-outline', color: '#eb445a' }
  ];

  constructor() {
    addIcons({documentTextOutline,chevronForwardOutline,personOutline,menuOutline,notificationsOutline,logOutOutline,folderOutline,addOutline,analyticsOutline,alertCircleOutline,listOutline,closeOutline,eyeOutline,homeOutline,cashOutline,starOutline,fileTrayFullOutline,downloadOutline,flagOutline,sendOutline,checkmarkOutline});
  }

  getLocalState(projectId: string): LocalState {
    if (!this.localState.has(projectId)) {
      this.localState.set(projectId, { newIssue: { description: '', severity: 'low' }, newResponse: '' });
    }
    return this.localState.get(projectId)!;
  }

  getLatestReport(project: Project): Report | null {
    return project.reports && project.reports.length > 0 ? project.reports[0] : null;
  }

  hasReports(project: Project): boolean {
    return !!(project.reports && project.reports.length > 0);
  }

  hasIssues(project: Project): boolean {
    return !!(project.issues && project.issues.length > 0);
  }

  getIssueCompletionStatus(project: Project): string {
    if (!project.issues || project.issues.length === 0) return 'No issues';
    const auditorIssues = project.issues.filter(issue => issue.source === 'auditor');
    if (auditorIssues.length === 0) return 'No auditor issues';
    const completedIssues = auditorIssues.filter(issue => issue.status === 'resolved' && issue.completedBy === 'contractor').length;
    const totalAuditorIssues = auditorIssues.length;
    return `${completedIssues} of ${totalAuditorIssues} auditor issues completed`;
  }

  getIssueCompletionIcon(project: Project): string {
    const auditorIssues = project.issues?.filter(issue => issue.source === 'auditor') || [];
    const allCompleted = auditorIssues.every(issue => issue.status === 'resolved' && issue.completedBy === 'contractor');
    return allCompleted ? 'checkmarkOutline' : 'closeOutline';
  }

  getIssueCompletionColor(project: Project): string {
    const auditorIssues = project.issues?.filter(issue => issue.source === 'auditor') || [];
    const allCompleted = auditorIssues.every(issue => issue.status === 'resolved' && issue.completedBy === 'contractor');
    return allCompleted ? 'green' : 'red';
  }

  async flagIssue(projectId: string) {
    const { newIssue } = this.getLocalState(projectId);
    if (!newIssue.description) {
      await this.showErrorToast('Issue description is required');
      return;
    }

    try {
      const project = await this.projectService.getProject(projectId).toPromise();
      if (!project) {
        await this.showErrorToast('Project not found');
        return;
      }

      if (project.status !== 'accepted' && project.status !== 'active') {
        await this.showErrorToast('Cannot flag issue. Project must be in accepted or active status!');
        return;
      }

      const newIssueData: Issue = {
        id: crypto.randomUUID(),
        description: newIssue.description,
        status: 'open',
        severity: newIssue.severity,
        source: 'client',
        response: undefined,
        completedBy: undefined
      };
      await this.projectService.flagIssue(projectId, newIssueData).toPromise();
      await this.showToast('Issue flagged to auditor!', 'success');
      this.localState.set(projectId, { ...this.getLocalState(projectId), newIssue: { description: '', severity: 'low' } });
    } catch (error) {
      console.error('Error flagging issue:', error);
      await this.showErrorToast('Failed to flag issue');
    }
  }

  async addResponse(projectId: string) {
    const { newResponse } = this.getLocalState(projectId);
    if (!newResponse) {
      await this.showErrorToast('Response is required');
      return;
    }
    try {
      const project = await this.projectService.getProject(projectId).toPromise();
      if (project && project.issues && project.issues.length > 0) {
        const latestIssue = project.issues[project.issues.length - 1];
        if (latestIssue && latestIssue.source === 'client') {
          latestIssue.response = { text: newResponse, evidence: undefined };
          this.projectService.updateProject(project).subscribe(async () => {
            await this.showToast('Response sent to auditor!', 'success');
            this.localState.set(projectId, { ...this.getLocalState(projectId), newResponse: '' });
          }, error => this.showErrorToast('Failed to send response'));
        }
      }
    } catch (error) {
      console.error('Error adding response:', error);
      await this.showErrorToast('Failed to send response');
    }
  }

  async approveReport(projectId: string) {
    try {
      const project = await this.projectService.getProject(projectId).toPromise();
      if (project && this.hasReports(project)) {
        this.projectService.updateProject({ ...project, status: 'accepted' }).subscribe(async () => {
          await this.showToast('Report approved and payment initiated!', 'success');
        }, error => this.showErrorToast('Approval failed'));
      }
    } catch (error) {
      console.error('Error approving report:', error);
      await this.showErrorToast('Approval failed');
    }
  }

  async requestRevision(projectId: string) {
    try {
      const project = await this.projectService.getProject(projectId).toPromise();
      if (project && this.hasReports(project)) {
        this.projectService.updateProject({ ...project, status: 'revision-requested' }).subscribe(async () => {
          await this.showToast('Revision requested!', 'warning');
        }, error => this.showErrorToast('Request failed'));
      }
    } catch (error) {
      console.error('Error requesting revision:', error);
      await this.showErrorToast('Request failed');
    }
  }

  async navigateToPage(route: string, title: string) {
    try {
      await this.router.navigate([route]);
      await this.showToast(`Navigated to ${title}!`, 'success');
    } catch (error) {
      console.error('Navigation error:', error);
      await this.showErrorToast('Navigation failed');
    }
  }

  async openNotifications() {
    try {
      await this.router.navigate(['/client/notifications']);
      await this.showToast('Navigated to notifications!', 'success');
    } catch (error) {
      console.error('Navigation error:', error);
      await this.showErrorToast('Navigation failed');
    }
  }

  async downloadReport(reportUrl: string | undefined) {
    if (!reportUrl) {
      await this.showErrorToast('No report URL available');
      return;
    }
    const toast = await this.toastController.create({
      message: 'Downloading report...',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
    // Implement actual download (e.g., window.open(reportUrl))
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