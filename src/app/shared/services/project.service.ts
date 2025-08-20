import { Injectable, Injector } from '@angular/core';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { PaymentService, Payment } from '../services/payment.service';
import { catchError, map } from 'rxjs/operators';
import { NotificationService } from '../services/notification.service';
import { AuthService } from 'src/app/shared/services/auth.service';

export interface Project {
  progress: number;
  id: string;
  name: string;
  scope: string;
  budget: number;
  location: string;
  contractorName?: string;
  timeline: string;
  status: 'pending' | 'in-progress' | 'completed' | 'accepted' | 'rejected' | 'revision-requested' | 'active';
  qualityStandards?: string;
  auditorId?: string;
  auditorName?: string;
  auditorChanged?: boolean;
  milestones?: Milestone[];
  contractorId?: string | null;
  reports?: Report[];
  deadline?: Date | string;
  documents?: string[];
  documentApproval?: { [documentUrl: string]: boolean };
  documentRejectionReason?: { [documentUrl: string]: string }; // Tracks rejection reasons for each document
  createdDate?: string;
  issues?: Issue[];
  tasks?: Task[];
  payments: { id: string; projectId: string; amount: number; status: 'pending' | 'released'; invoiceUrl: string; date: string }[];
  siteVisits?: SiteVisit[];
  proposal?: Proposal;
  checklist?: { description: string, status: 'pending' | 'in-progress' | 'completed', isCustom?: boolean, taskId?: string }[];
  feedback?: { text: string, date: string }[];
}

export interface Report {
  url: string;
  metrics: string;
  complianceStatus: string;
  date: string;
}

export interface Task {
  id: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed';
  deadline: Date | string;
  completedBy?: 'contractor' | 'auditor';
  assignedTo?: 'contractor' | 'auditor';
  projectId?: string;
}

export interface Issue {
  id: string;
  description: string;
  status: 'open' | 'resolved';
  severity?: 'low' | 'medium' | 'high';
  response?: { text: string; evidence?: string[] };
  evidence?: string[];
  source?: 'auditor' | 'client';
  completedBy?: 'contractor' | 'auditor';
  assignedTo?: 'contractor' | 'auditor';
  projectId?: string;
}

export interface Milestone {
  id: string;
  title: string;
  targetDate: Date | string;
  status: 'pending' | 'completed';
}

export interface SiteVisit {
  id: string;
  date: string;
  status: 'planned' | 'completed';
}

export interface Proposal {
  cost: number;
  timeline: string;
}

export interface Contractor {
  id: string;
  name: string;
  expertise: string;
  rating: number;
  status: 'available' | 'assigned' | 'pending';
  proposal?: { cost: number; timeline: string; comment?: string };
}

export interface Auditor {
  id: string;
  username: string;
}

export interface ChartData {
  name: string;
  value: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private projectsKey = 'goAuditProjects';
  private projects: Project[] = this.loadProjects();
  private projectsSubject = new BehaviorSubject<Project[]>(this.projects);
  private apiUrl = 'http://localhost:5000/api';
  private notificationService: NotificationService | null = null;

  constructor(
    private http: HttpClient,
    private paymentService: PaymentService,
    private injector: Injector,
    private authService: AuthService
  ) {
    this.saveProjects();
  }

  private getNotificationService(): NotificationService {
    if (!this.notificationService) {
      this.notificationService = this.injector.get(NotificationService);
    }
    return this.notificationService;
  }

  private loadProjects(): Project[] {
    const savedProjects = localStorage.getItem(this.projectsKey);
    return savedProjects ? (JSON.parse(savedProjects) as Project[]) : [];
  }

  private saveProjects(): void {
    try {
      localStorage.setItem(this.projectsKey, JSON.stringify(this.projects));
      this.projectsSubject.next([...this.projects]);
    } catch (error) {
      console.error('Failed to save projects:', error);
    }
  }

  getProjects(): Observable<Project[]> {
    return this.projectsSubject.asObservable();
  }

  getProject(projectId: string): Observable<Project | undefined> {
    return of(this.projects.find(p => p.id === projectId));
  }

  getAssignedProjects(): Observable<Project[]> {
    const currentUserId = this.authService.getCurrentUser()?.id;
    return this.projectsSubject.asObservable().pipe(
      map(projects => projects.filter(p => p.auditorId === currentUserId))
    );
  }

  createProject(project: Project): Observable<Project> {
    const newProject: Project = {
      ...project,
      id: project.id || crypto.randomUUID(),
      status: project.status || 'pending',
      budget: Number(project.budget) || 0,
      progress: Number(project.progress) || 0,
      reports: project.reports || [],
      issues: project.issues || [],
      tasks: project.tasks || [],
      milestones: project.milestones || [],
      payments: project.payments || [],
      siteVisits: project.siteVisits || [],
      checklist: project.checklist || [],
      feedback: project.feedback || [],
      createdDate: project.createdDate || new Date().toISOString().split('T')[0],
      contractorId: project.contractorId || null,
      documentApproval: project.documentApproval || {},
      documentRejectionReason: project.documentRejectionReason || {}
    };
    if (newProject.payments) {
      newProject.payments.forEach(payment =>
        this.paymentService.createPayment({ ...payment, projectId: newProject.id }).subscribe()
      );
    }
    this.projects.push(newProject);
    this.saveProjects();
    this.getNotificationService().syncNotificationsWithProjects(this.projects);

    if (newProject.auditorId) {
      this.getNotificationService().sendNotification({
        message: `New project "${newProject.name}" assigned to you by client.`,
        recipient: 'auditor',
        sender: 'client',
        type: 'new-project',
        projectId: newProject.id,
        auditorId: newProject.auditorId
      }).subscribe();
    }
    return of(newProject);
  }

  updateProject(project: Project): Observable<void> {
    const index = this.projects.findIndex(p => p.id === project.id);
    if (index !== -1) {
      this.projects[index] = { ...this.projects[index], ...project, contractorId: project.contractorId || null };
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  deleteProject(projectId: string): Observable<boolean> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (project.status === 'active' || project.status === 'in-progress') {
        this.getNotificationService().sendNotification({
          message: `Project "${project.name}" cannot be deleted as it is already active or in progress.`,
          recipient: 'contractor',
          sender: 'system',
          type: 'message',
          projectId: projectId
        }).subscribe();
        return of(false);
      }

      if (project.contractorId) {
        this.paymentService.getPayments(projectId).subscribe(payments => {
          payments.forEach(p => this.paymentService.updatePayment({ ...p, status: 'disputed' }).subscribe());
        });
      }
      this.projects = this.projects.filter(p => p.id !== projectId);
      this.saveProjects();
      this.getNotificationService().removeProjectNotifications(projectId).subscribe();

      if (project.auditorId) {
        this.getNotificationService().sendNotification({
          message: `Project "${project.name}" has been deleted by the contractor.`,
          recipient: 'auditor',
          sender: 'contractor',
          type: 'message',
          projectId: projectId,
          auditorId: project.auditorId
        }).subscribe();
      }

      if (project.contractorId) {
        this.getNotificationService().sendNotification({
          message: `Project "${project.name}" has been deleted by the contractor.`,
          recipient: 'contractor',
          sender: 'system',
          type: 'message',
          projectId: projectId,
          contractorId: project.contractorId ?? undefined
        }).subscribe();
      }

      this.getNotificationService().syncNotificationsWithProjects(this.projects);
      return of(true);
    }
    return of(false);
  }

  assignAuditor(projectId: string, auditorId: string): Observable<Project | undefined> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const previousAuditorId = project.auditorId;
      project.auditorId = auditorId;
      project.auditorChanged = project.auditorId !== previousAuditorId;

      this.getLoggedInAuditors().subscribe(auditors => {
        const auditor = auditors.find(a => a.id === auditorId);
        if (auditor) {
          project.auditorName = auditor.username;
          this.saveProjects();
          this.getNotificationService().syncNotificationsWithProjects(this.projects);
        }
      });

      this.getNotificationService().sendNotification({
        message: `You have been assigned to project "${project.name}".`,
        recipient: 'auditor',
        sender: 'system',
        type: 'assignment',
        projectId: projectId,
        auditorId: auditorId
      }).subscribe();

      if (previousAuditorId) {
        this.getNotificationService().sendNotification({
          message: `You have been unassigned from project "${project.name}".`,
          recipient: 'auditor',
          sender: 'system',
          type: 'assignment',
          projectId: projectId,
          auditorId: previousAuditorId
        }).subscribe();
      }
    }
    return of(project);
  }

  assignContractor(projectId: string, contractorId: string | null): Observable<Project | undefined> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const previousContractorId = project.contractorId;
      project.contractorId = contractorId;

      this.getContractors().subscribe(contractors => {
        const contractor = contractors.find(c => c.id === contractorId);
        project.contractorName = contractor ? contractor.name : project.contractorId ? project.contractorName || 'Unknown' : 'Not Assigned';
        this.saveProjects();
        this.getNotificationService().syncNotificationsWithProjects(this.projects);
      });

      if (contractorId) {
        this.getNotificationService().sendNotification({
          message: `You have been assigned to project "${project.name}".`,
          recipient: 'contractor',
          sender: 'system',
          type: 'assignment',
          projectId: projectId,
          contractorId: contractorId
        }).subscribe();
      }

      if (previousContractorId && previousContractorId !== contractorId) {
        this.getNotificationService().sendNotification({
          message: `You have been unassigned from project "${project.name}".`,
          recipient: 'contractor',
          sender: 'system',
          type: 'assignment',
          projectId: projectId,
          contractorId: previousContractorId
        }).subscribe();
      }
    }
    return of(project);
  }

  flagIssue(projectId: string, issue: Issue): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.issues) project.issues = [];
      issue.projectId = projectId;
      project.issues = [...project.issues, { ...issue, id: crypto.randomUUID(), source: 'client', assignedTo: 'auditor' }];
      this.getNotificationService().sendNotification({
        message: `New issue "${issue.description}" reported by client for project ${project.name}.`,
        recipient: 'auditor',
        sender: 'client',
        type: 'issue',
        projectId: projectId,
        issueId: project.issues[project.issues.length - 1].id,
        auditorId: project.auditorId
      }).subscribe();
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  rejectProject(projectId: string, contractorId: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project && project.contractorId === contractorId && project.status !== 'completed') {
      project.status = 'rejected';
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);

      if (project.auditorId) {
        this.getNotificationService().sendNotification({
          message: `Project "${project.name}" has been rejected by the contractor.`,
          recipient: 'client',
          sender: 'contractor',
          type: 'message',
          projectId: projectId,
          auditorId: project.auditorId
        }).subscribe();
      }

      this.getNotificationService().sendNotification({
        message: `Project "${project.name}" has been rejected by the contractor.`,
        recipient: 'auditor',
        sender: 'contractor',
        type: 'message',
        projectId: projectId,
        auditorId: project.auditorId
      }).subscribe();
    }
    return of(void 0);
  }

  updateIssueResponse(projectId: string, issueId: string, response: { text: string; evidence?: string[] }): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project && project.issues) {
      const issue = project.issues.find(i => i.id === issueId);
      if (issue) {
        issue.response = { text: response.text, evidence: response.evidence || issue.response?.evidence || [] };
        issue.status = response.text.trim() || (response.evidence?.length ?? 0) > 0 ? 'resolved' : 'open';
        issue.completedBy = 'auditor';
        this.getNotificationService().sendNotification({
          message: `Issue "${issue.description}" updated by auditor for project ${project.name}.`,
          recipient: 'client',
          sender: 'auditor',
          type: 'issue',
          projectId: projectId,
          issueId: issueId
        }).subscribe();
        this.saveProjects();
        this.getNotificationService().syncNotificationsWithProjects(this.projects);
      }
    }
    return of(void 0);
  }

  assignIssueToContractor(projectId: string, issueId: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project && project.issues && project.contractorId && project.status === 'active') {
      const issue = project.issues.find(i => i.id === issueId);
      if (issue) {
        issue.assignedTo = 'contractor';
        this.saveProjects();
        this.getNotificationService().sendNotification({
          message: `New issue "${issue.description}" assigned to you for project ${project.name}.`,
          recipient: 'contractor',
          sender: 'auditor',
          type: 'issue',
          projectId: projectId,
          issueId: issueId,
          contractorId: project.contractorId ?? undefined
        }).subscribe();
        this.getNotificationService().syncNotificationsWithProjects(this.projects);
      }
    }
    return of(void 0);
  }

  getIssues(projectId: string): Observable<Issue[]> {
    const project = this.projects.find(p => p.id === projectId);
    return of(project?.issues?.filter(i => i.projectId === projectId) || []);
  }

  updateIssue(issue: Issue): Observable<void> {
    const project = this.projects.find(p => p.issues?.some(i => i.id === issue.id));
    if (project && project.issues) {
      const index = project.issues.findIndex(i => i.id === issue.id);
      if (index !== -1) {
        project.issues[index] = { ...project.issues[index], ...issue };
        this.saveProjects();
        this.getNotificationService().sendNotification({
          message: `Issue "${issue.description}" has been updated for project ${project.name}.`,
          recipient: issue.assignedTo === 'contractor' ? 'contractor' : 'client',
          sender: issue.completedBy || 'system',
          type: 'issue',
          projectId: project.id,
          issueId: issue.id,
          contractorId: issue.assignedTo === 'contractor' ? (project.contractorId ?? undefined) : undefined,
          auditorId: issue.assignedTo === 'auditor' ? project.auditorId : undefined
        }).subscribe();
        this.getNotificationService().syncNotificationsWithProjects(this.projects);
      }
    }
    return of(void 0);
  }

  updateTask(projectId: string, task: Task): Observable<void> {
  const project = this.projects.find(p => p.id === projectId);
  if (project) {
    if (!project.tasks) project.tasks = [];
    const existingTask = project.tasks.find(t => t.id === task.id);
    if (existingTask) {
      Object.assign(existingTask, task, { projectId: projectId });
    } else {
      if (project.status === 'accepted' || project.status === 'active') {
        // Check for duplicates across all projects before adding
        const allTasks = this.projects.reduce((acc, p) => [...acc, ...(p.tasks || [])], [] as Task[]);
        if (!allTasks.some(t => t.id === task.id)) {
          project.tasks = [...project.tasks, { ...task, id: task.id || crypto.randomUUID(), assignedTo: 'auditor', projectId: projectId }];
        } else {
          console.warn(`Task with id ${task.id} already exists globally. Skipping duplicate.`);
        }
      } else {
        console.warn(`Cannot add task "${task.description}" to project "${project.name}" until accepted by auditor.`);
        return of(void 0);
      }
    }
    this.getNotificationService().sendNotification({
      message: `New task "${task.description}" reported by client for project ${project.name}.`,
      recipient: 'auditor',
      sender: 'client',
      type: 'task',
      projectId: projectId,
      taskId: project.tasks.find(t => t.description === task.description)?.id || task.id,
      auditorId: project.auditorId
    }).subscribe();
    this.saveProjects();
    this.getNotificationService().syncNotificationsWithProjects(this.projects);
  }
  return of(void 0);
}

  assignTaskToContractor(projectId: string, taskId: string): Observable<void> {
  const project = this.projects.find(p => p.id === projectId);
  if (project && project.contractorId && project.status === 'active') {
    // Find the task in the global task list
    const allTasks = this.projects.reduce((acc, p) => [...acc, ...(p.tasks || [])], [] as Task[]);
    const task = allTasks.find(t => t.id === taskId);
    if (task) {
      task.assignedTo = 'contractor';
      task.projectId = projectId; // Update task's projectId to the target project
      // Add task to the project's tasks if it doesn't already exist
      if (!project.tasks) project.tasks = [];
      if (!project.tasks.some(t => t.id === taskId)) {
        project.tasks.push(task);
      }
      this.saveProjects();
      this.getNotificationService().sendNotification({
        message: `Task "${task.description}" assigned to you for project "${project.name}".`,
        recipient: 'contractor',
        sender: 'auditor',
        type: 'task',
        projectId: projectId,
        taskId: taskId,
        contractorId: project.contractorId ?? undefined
      }).subscribe();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
  }
  return of(void 0);
}

  getTasks(projectId: string): Observable<Task[]> {
    const project = this.projects.find(p => p.id === projectId);
    return of(project?.tasks?.filter(t => t.projectId === projectId) || []);
  }

  getAllTasks(): Observable<Task[]> {
  const allTasks = this.projects.reduce((acc, project) => {
    return [...acc, ...(project.tasks || [])];
  }, [] as Task[]);
  console.log('All tasks before deduplication:', allTasks); // Debug log
  return of(allTasks);
}

  uploadProgress(projectId: string, fileUrl: string, description: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.documents) project.documents = [];
      project.documents.push(`${fileUrl}?desc=${encodeURIComponent(description)}`);
      project.progress = Math.min((project.progress || 0) + 10, 100);
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  removeDocumentFromProject(projectId: string, documentUrl: string, rejectionReason?: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project && project.documents) {
      project.documents = project.documents.filter(doc => doc !== documentUrl);
      if (project.documentApproval) {
        delete project.documentApproval[documentUrl];
      }
      if (rejectionReason && project.documentRejectionReason) {
        project.documentRejectionReason[documentUrl] = rejectionReason;
      }
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  approveDocument(projectId: string, documentUrl: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.documentApproval) project.documentApproval = {};
      project.documentApproval[documentUrl] = true;
      if (project.documentRejectionReason) {
        delete project.documentRejectionReason[documentUrl]; // Clear any previous rejection reason
      }
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  rejectDocument(projectId: string, documentUrl: string, reason: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.documentRejectionReason) project.documentRejectionReason = {};
      project.documentRejectionReason[documentUrl] = reason;
      if (project.documentApproval) {
        project.documentApproval[documentUrl] = false; // Mark as unapproved if rejected
      }
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  getMilestones(projectId: string): Observable<Milestone[]> {
    const project = this.projects.find(p => p.id === projectId);
    return of(project?.milestones || []);
  }

  updateMilestone(milestone: Milestone): Observable<void> {
    const project = this.projects.find(p => p.milestones?.some(m => m.id === milestone.id));
    if (project && project.milestones) {
      const index = project.milestones.findIndex(m => m.id === milestone.id);
      if (index !== -1) {
        project.milestones[index] = milestone;
        this.saveProjects();
        this.getNotificationService().syncNotificationsWithProjects(this.projects);
      }
    }
    return of(void 0);
  }

  planSiteVisit(projectId: string, date: string): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.siteVisits) project.siteVisits = [];
      project.siteVisits = [...project.siteVisits, { id: crypto.randomUUID(), date, status: 'planned' }];
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }

  getChartData(): Observable<ChartData[]> {
    const activeCount = this.projects.filter(p => p.status === 'active').length;
    const acceptedCount = this.projects.filter(p => p.status === 'accepted').length;
    const pendingCount = this.projects.filter(p => p.status === 'pending').length;
    return of([
      { name: 'Active', value: activeCount },
      { name: 'Accepted', value: acceptedCount },
      { name: 'Pending', value: pendingCount }
    ].filter(item => item.value > 0));
  }

  getProjectBudget(projectId: string): Observable<number> {
    const project = this.projects.find(p => p.id === projectId);
    return of(project?.budget || 0);
  }

  checkMilestoneCompletion(projectId: string): void {
    const project = this.projects.find(p => p.id === projectId);
    if (project && project.milestones && project.tasks) {
      project.milestones.forEach(milestone => {
        const relatedTasks = (project.tasks || []).filter(t => t.description.toLowerCase().includes(milestone.title.split(' ')[0].toLowerCase()));
        if (relatedTasks.every(t => t.status === 'completed') && milestone.status !== 'completed') {
          milestone.status = 'completed';
          this.saveProjects();
          this.getNotificationService().syncNotificationsWithProjects(this.projects);
        }
      });
    }
  }

  getContractors(): Observable<Contractor[]> {
    return this.http.get<Contractor[]>(`${this.apiUrl}/auditors/logged-in-contractors`, {
      headers: { Authorization: `Bearer ${this.authService.getToken()}` }
    }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error fetching contractors:', error);
        return of([]);
      })
    );
  }

  getLoggedInAuditors(): Observable<Auditor[]> {
    return this.http.get<Auditor[]>(`${this.apiUrl}/auditors/logged-in`, {
      headers: { Authorization: `Bearer ${this.authService.getToken()}` }
    }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error fetching auditors:', error);
        return of([]);
      })
    );
  }

  getCurrentUser() {
    return this.authService.getCurrentUser();
  }

  addDocumentToProject(projectId: string, urls: string[]): Observable<void> {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.documents) project.documents = [];
      if (!project.documentApproval) project.documentApproval = {};
      if (!project.documentRejectionReason) project.documentRejectionReason = {};
      project.documents = [...project.documents, ...urls.map(url => `${url}`)];
      urls.forEach(url => {
        project.documentApproval![url] = false;
        project.documentRejectionReason![url] = '';
      });
      this.saveProjects();
      this.getNotificationService().syncNotificationsWithProjects(this.projects);
    }
    return of(void 0);
  }
}