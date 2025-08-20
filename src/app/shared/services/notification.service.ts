import { Injectable, Injector } from '@angular/core';
import { map, Observable, of, BehaviorSubject } from 'rxjs';
import { ProjectService, Project, Task, Issue } from './project.service';
import { AuthService } from 'src/app/shared/services/auth.service';

export interface Notification {
  id: string;
  message: string;
  date: string;
  recipient: 'client' | 'auditor' | 'contractor';
  sender: 'client' | 'auditor' | 'contractor' | 'system';
  type?: 'issue' | 'new-project' | 'task' | 'message' | 'assignment' | 'site_visit' | 'report_submission' | 'feedback' | 'document_status' | 'document_upload' | 'document_approval' | 'document_rejection' | 'project-completed';
  projectId?: string;
  read?: boolean;
  taskId?: string;
  issueId?: string;
  auditorId?: string;
  contractorId?: string;
  attachments?: string[];
  senderName?: string;
  additionalData?: {
    auditorName?: string;
    contractorName?: string;
    recipientAuditorName?: string;
    documentId?: string;
    documentUrl?: string;
    projectId?: string;
    rejectionReason?: string; // Added to support rejection reason
  };
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<{ [key: string]: Notification[] }>({});
  private notificationsKey = 'goAuditNotifications';
  private maxNotifications = 50;
  private notifications: { [key: string]: Notification[] } = this.loadNotifications();
  private projectService: ProjectService | null = null;

  constructor(private injector: Injector, private authService: AuthService) {
    this.notificationsSubject.next({ ...this.notifications });
    this.initializeProjectService();
  }

  private initializeProjectService(): void {
    try {
      this.projectService = this.injector.get(ProjectService);
      this.syncNotificationsWithProjects();
    } catch (error) {
      console.error('Failed to initialize ProjectService:', error);
    }
  }

  private loadNotifications(): { [key: string]: Notification[] } {
    try {
      const savedNotifications = localStorage.getItem(this.notificationsKey);
      const loaded = savedNotifications ? JSON.parse(savedNotifications) : {};
      const normalizedNotifications: { [key: string]: Notification[] } = {};
      Object.keys(loaded).forEach(key => {
        const value = loaded[key];
        normalizedNotifications[key] = Array.isArray(value) ? value.slice(-this.maxNotifications) : [];
      });
      console.log('Loaded notifications from localStorage:', normalizedNotifications);
      return normalizedNotifications;
    } catch (error) {
      console.error('Failed to load notifications from localStorage:', error);
      return {};
    }
  }

  private saveNotifications(): void {
    try {
      localStorage.setItem(this.notificationsKey, JSON.stringify(this.notifications));
      console.log('Saved notifications to localStorage:', this.notifications);
      this.notificationsSubject.next({ ...this.notifications });
    } catch (error) {
      console.error('Failed to save notifications to localStorage:', error);
      return;
    }
  }

  getNotifications(recipient: 'auditor' | 'contractor' | 'client'): Observable<Notification[]> {
    return this.notificationsSubject.asObservable().pipe(
      map(notifications => {
        const currentUser = this.authService.getCurrentUser();
        const userId = currentUser?.id;
        if (!userId) {
          console.warn(`No user ID found for recipient: ${recipient}`);
          return [];
        }
        const userNotifications = notifications[userId] || [];
        console.log(`Notifications for ${recipient} (userId: ${userId}):`, userNotifications);
        return userNotifications;
      })
    );
  }

  getCurrentUser() {
    return this.authService.getCurrentUser();
  }

  sendNotification(notification: {
    message: string;
    recipient: 'client' | 'auditor' | 'contractor';
    sender: 'client' | 'auditor' | 'contractor' | 'system';
    type?: 'issue' | 'new-project' | 'task' | 'message' | 'assignment' | 'site_visit' | 'report_submission' | 'feedback' | 'document_status' | 'document_upload' | 'document_approval' | 'document_rejection' | 'project-completed';
    projectId?: string;
    taskId?: string;
    issueId?: string;
    auditorId?: string;
    contractorId?: string;
    attachments?: string[];
    additionalData?: { auditorName?: string; contractorName?: string; recipientAuditorName?: string; documentId?: string; documentUrl?: string; projectId?: string; rejectionReason?: string };
  }): Observable<void> {
    if (notification.recipient === 'auditor' && !notification.auditorId) {
      console.warn('Auditor ID not provided for auditor notification:', notification);
      return of(void 0);
    }
    if (notification.recipient === 'contractor' && !notification.contractorId) {
      console.warn('Contractor ID not provided for contractor notification:', notification);
      return of(void 0);
    }

    const currentUser = this.authService.getCurrentUser();
    const username = this.authService.getUsername() || currentUser?.id || (notification.sender === 'auditor' ? 'Auditor' : 'Contractor');

    const additionalData = {
      ...notification.additionalData,
      ...(notification.type === 'message' && {
        auditorName: notification.sender === 'auditor' ? username : notification.additionalData?.auditorName,
        contractorName: notification.sender === 'contractor' ? username : notification.additionalData?.contractorName,
        recipientAuditorName: notification.recipient === 'auditor' ? notification.additionalData?.recipientAuditorName : undefined
      }),
      ...(notification.type === 'document_upload' && notification.attachments && notification.projectId && {
        documentId: crypto.randomUUID(),
        documentUrl: notification.attachments[0],
        projectId: notification.projectId
      })
    };

    const newNotification: Notification = {
      ...notification,
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      read: false,
      additionalData,
      senderName: notification.sender === 'auditor' ? additionalData.auditorName : 
                  notification.sender === 'contractor' ? additionalData.contractorName : 
                  notification.sender
    };

    let recipientKey: string;
    if (notification.auditorId) {
      recipientKey = notification.auditorId;
    } else if (notification.contractorId) {
      recipientKey = notification.contractorId;
    } else {
      recipientKey = notification.recipient;
    }

    if (!this.notifications[recipientKey]) {
      this.notifications[recipientKey] = [];
    }
    this.notifications[recipientKey].push(newNotification);
    if (this.notifications[recipientKey].length > this.maxNotifications) {
      this.notifications[recipientKey] = this.notifications[recipientKey].slice(-this.maxNotifications);
    }

    const senderKey = currentUser?.id || 'unknown';
    if (notification.type === 'message' && senderKey !== recipientKey) {
      if (!this.notifications[senderKey]) {
        this.notifications[senderKey] = [];
      }
      this.notifications[senderKey].push(newNotification);
      if (this.notifications[senderKey].length > this.maxNotifications) {
        this.notifications[senderKey] = this.notifications[senderKey].slice(-this.maxNotifications);
      }
    }

    if (this.projectService && notification.type === 'document_upload' && notification.projectId && notification.attachments) {
      this.projectService.addDocumentToProject(notification.projectId, notification.attachments).subscribe({
        next: () => {
          console.log(`Document added to project ${notification.projectId}`);
        },
        error: (err) => {
          console.error('Failed to add document to project:', err);
        }
      });
    }

    this.saveNotifications();
    console.log('Notification sent:', { recipientKey, senderKey, notification: newNotification });

    if (this.projectService) {
      this.projectService.getProjects().subscribe({
        next: (projects) => this.syncNotificationsWithProjects(projects),
        error: (err) => console.error('Failed to sync notifications with projects:', err)
      });
    } else {
      console.warn('ProjectService not initialized; skipping project sync');
    }

    return of(void 0);
  }

  markAsRead(notificationId: string): Observable<void> {
    let updated = false;
    Object.keys(this.notifications).forEach(key => {
      const index = this.notifications[key].findIndex(n => n.id === notificationId);
      if (index !== -1) {
        this.notifications[key][index].read = true;
        updated = true;
      }
    });
    if (updated) {
      this.saveNotifications();
    }
    return of(void 0);
  }

  getUnreadCount(recipient: 'auditor' | 'contractor' | 'client'): Observable<number> {
    return this.getNotifications(recipient).pipe(
      map(notifications => notifications.filter(n => !n.read).length)
    );
  }

  removeNotification(filter: { type: 'issue' | 'task'; projectId: string; taskId?: string; issueId?: string }): Observable<void> {
    let updated = false;
    const currentNotifications = { ...this.notifications };
    Object.keys(currentNotifications).forEach(key => {
      const updatedNotifications = currentNotifications[key].filter(n => {
        if (n.type !== filter.type || n.projectId !== filter.projectId) return true;
        if (filter.taskId && n.taskId !== filter.taskId) return true;
        if (filter.issueId && n.issueId !== filter.issueId) return true;
        return false;
      });
      if (currentNotifications[key].length !== updatedNotifications.length) {
        currentNotifications[key] = updatedNotifications;
        updated = true;
      }
    });

    if (updated) {
      this.notifications = currentNotifications;
      this.saveNotifications();
    }
    return of(void 0);
  }

  removeProjectNotifications(projectId: string): Observable<void> {
    let updated = false;
    const currentNotifications = { ...this.notifications };
    Object.keys(currentNotifications).forEach(key => {
      const updatedNotifications = currentNotifications[key].filter(n => n.projectId !== projectId);
      if (currentNotifications[key].length !== updatedNotifications.length) {
        currentNotifications[key] = updatedNotifications;
        updated = true;
      }
    });

    if (updated) {
      this.notifications = currentNotifications;
      this.saveNotifications();
    }
    return of(void 0);
  }

  clearUserNotifications(userId: string): Observable<void> {
    if (this.notifications[userId]) {
      this.notifications[userId] = [];
      this.saveNotifications();
    }
    return of(void 0);
  }

  syncNotificationsWithProjects(projects?: Project[]): void {
    if (!this.projectService && !projects) {
      console.warn('ProjectService not initialized and no projects provided');
      return;
    }

    const currentProjects = projects || (this.projectService ? this.projectService.getProjects() : of([]));
    if ('subscribe' in currentProjects) {
      currentProjects.subscribe({
        next: (loadedProjects: Project[]) => {
          const currentNotifications = { ...this.notifications };
          let updated = false;
          Object.keys(currentNotifications).forEach(key => {
            const validNotifications = currentNotifications[key].filter((notification: Notification) => {
              if (!notification.projectId) return true;
              const project = loadedProjects.find((p: Project) => p.id === notification.projectId);
              if (!project) {
                console.warn(`Project ${notification.projectId} not found for notification ${notification.id}`);
                return false;
              }
              if (notification.type === 'task' && notification.taskId) {
                return project.tasks?.some((t: Task) => t.id === notification.taskId && t.assignedTo === 'contractor');
              } else if (notification.type === 'issue' && notification.issueId) {
                return project.issues?.some((i: Issue) => i.id === notification.issueId && (i.assignedTo === 'contractor' || i.assignedTo === 'auditor'));
              } else if (notification.type === 'document_upload' && notification.additionalData?.projectId) {
                return project.id === notification.additionalData.projectId;
              }
              return true;
            });
            if (currentNotifications[key].length !== validNotifications.length) {
              currentNotifications[key] = validNotifications;
              updated = true;
            }
          });

          if (updated) {
            this.notifications = currentNotifications;
            this.saveNotifications();
          }
        },
        error: (err) => console.error('Failed to sync notifications with projects:', err)
      });
    } else {
      const loadedProjects = currentProjects as Project[];
      const currentNotifications = { ...this.notifications };
      let updated = false;
      Object.keys(currentNotifications).forEach(key => {
        const validNotifications = currentNotifications[key].filter((notification: Notification) => {
          if (!notification.projectId) return true;
          const project = loadedProjects.find((p: Project) => p.id === notification.projectId);
          if (!project) {
            console.warn(`Project ${notification.projectId} not found for notification ${notification.id}`);
            return false;
          }
          if (notification.type === 'task' && notification.taskId) {
            return project.tasks?.some((t: Task) => t.id === notification.taskId && t.assignedTo === 'contractor');
          } else if (notification.type === 'issue' && notification.issueId) {
            return project.issues?.some((i: Issue) => i.id === notification.issueId && (i.assignedTo === 'contractor' || i.assignedTo === 'auditor'));
          } else if (notification.type === 'document_upload' && notification.additionalData?.projectId) {
            return project.id === notification.additionalData.projectId;
          }
          return true;
        });
        if (currentNotifications[key].length !== validNotifications.length) {
          currentNotifications[key] = validNotifications;
          updated = true;
        }
      });

      if (updated) {
        this.notifications = currentNotifications;
        this.saveNotifications();
      }
    }
  }
}