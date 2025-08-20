import { Component, inject, ViewChild, ElementRef, ChangeDetectorRef, NgZone, ViewChildren, QueryList } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonTextarea, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption } from '@ionic/angular/standalone';
import { NotificationService, Notification } from '../../shared/services/notification.service';
import { Observable, map, catchError, of, timer, Subscription, firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, chatbubblesOutline, homeOutline, moonOutline, peopleOutline, locationOutline, sendOutline, paperPlaneOutline, attachOutline, cashOutline, hammerOutline } from 'ionicons/icons';
import { FileUploadService } from '../../shared/services/file-upload.service';
import { ProjectService, Project } from '../../shared/services/project.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { FormsModule } from '@angular/forms';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface Message {
  id: string;
  message: string;
  date: Date;
  sender: 'auditor' | 'contractor';
  attachments?: string[];
  recipientId?: string;
  senderName?: string;
  recipientName?: string;
}

interface Auditor {
  id: string;
  name: string;
}

@Component({
  selector: 'app-contractor-communication',
  templateUrl: './communication.component.html',
  styleUrls: ['./communication.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonTextarea, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, FormsModule]
})
export class ContractorCommunicationComponent {
  private notificationService = inject(NotificationService);
  private toastController = inject(ToastController);
  private router = inject(Router);
  private fileUploadService = inject(FileUploadService);
  private projectService = inject(ProjectService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);

  username: string = this.authService.getUsername() || 'Contractor';
  notifications$: Observable<Notification[]> = this.notificationService.getNotifications('contractor').pipe(
    map(notifications => notifications.filter(n => n.contractorId === this.authService.getCurrentUser()?.id && n.type !== 'message')),
    catchError(err => {
      console.error('Error fetching notifications:', err);
      this.showToast('Failed to load notifications', 'danger');
      return of([]);
    })
  );
  unreadCount$: Observable<number> = this.notificationService.getUnreadCount('contractor');
  activeProjects$: Observable<Project[]> = this.projectService.getProjects().pipe(
    map(projects => projects.filter(p => p.contractorId === this.authService.getCurrentUser()?.id && p.status === 'active'))
  );
  sentMessages: Message[] = [];
  inboxMessages: Message[] = [];
  newMessage: string = '';
  selectedAuditorId: string = '';
  selectedAuditorName: string = '';
  projectFiles: { [projectId: string]: File | null } = {};
  private projects: Project[] = []; // Cache for project data
  private projectSubscription: Subscription | null = null;

  auditors$: Observable<Auditor[]> = this.projectService.getProjects().pipe(
    map(projects => {
      const filtered = projects.filter(p => p.contractorId === this.authService.getCurrentUser()?.id && p.status === 'active' && p.auditorName);
      const auditorMap = new Map<string, Auditor>();
      filtered.forEach(p => {
        const name = p.auditorName!;
        if (!auditorMap.has(name)) {
          auditorMap.set(name, {
            id: p.auditorId || `auditor-${name.toLowerCase().replace(/\s+/g, '-')}`,
            name
          });
        }
      });
      const auditors = Array.from(auditorMap.values());
      console.log('Fetched auditors for dropdown:', auditors);
      return auditors;
    }),
    catchError(err => {
      console.error('Error fetching auditors from projects:', err);
      this.showToast('Failed to load auditors', 'danger');
      return of([]);
    })
  );

  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/contractor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Acceptance', route: '/contractor/project-acceptance', icon: 'document-text-outline', color: '#ff9800' },
    { title: 'Work Progress', route: '/contractor/work-progress', icon: 'send-outline', color: '#2196f3' },
    { title: 'Communication', route: '/contractor/communication', icon: 'chatbubbles-outline', color: '#4caf50' },
    { title: 'Payment', route: '/contractor/payment', icon: 'cash-outline', color: '#8bc34a' }
  ];

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('messageContent') messageContent!: ElementRef<HTMLIonTextareaElement>;
  @ViewChildren('projectFileInput') projectFileInputs!: QueryList<ElementRef<HTMLInputElement>>;

  constructor() {
    addIcons({ documentTextOutline, hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, chatbubblesOutline, homeOutline, moonOutline, peopleOutline, locationOutline, sendOutline, paperPlaneOutline, attachOutline, cashOutline });
    this.loadInitialMessages();
    // Cache project data to avoid repeated async calls
    this.projectSubscription = this.activeProjects$.subscribe({
      next: (projects) => {
        this.projects = projects;
        console.log('Cached projects:', projects.length);
        this.ngZone.run(() => {
          this.cdr.markForCheck();
        });
      },
      error: (err) => {
        console.error('Error caching projects:', err);
        this.showToast('Failed to load projects', 'danger');
      }
    });
  }

  ngOnDestroy() {
    // Clean up subscription to prevent memory leaks
    if (this.projectSubscription) {
      this.projectSubscription.unsubscribe();
    }
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color
    });
    await toast.present();
  }

  private loadInitialMessages(): void {
    const currentUserId = this.authService.getCurrentUser()?.id;
    console.log('Current contractor ID:', currentUserId);
    this.notificationService.getNotifications('contractor').subscribe({
      next: (notifications) => {
        if (!Array.isArray(notifications)) {
          console.error('Notifications data is not an array:', notifications);
          notifications = [];
        }
        console.log('Raw notifications for contractor:', notifications);
        const seenMessageIds = new Set<string>();
        const messages: Message[] = notifications
          .filter(n => n.type === 'message' && n.contractorId === currentUserId)
          .map(n => ({
            id: n.id,
            message: n.message || '',
            date: n.date ? new Date(n.date) : new Date(),
            sender: n.sender as 'auditor' | 'contractor',
            attachments: Array.isArray(n.attachments) ? n.attachments : [],
            recipientId: n.sender === 'contractor' ? n.auditorId : n.contractorId,
            senderName: n.senderName,
            recipientName: n.sender === 'contractor' ? n.additionalData?.recipientAuditorName || n.additionalData?.auditorName : n.additionalData?.contractorName
          }))
          .filter(m => {
            if (seenMessageIds.has(m.id)) return false;
            seenMessageIds.add(m.id);
            return true;
          });
        console.log('Filtered messages:', messages);
        this.sentMessages = messages.filter(m => m.sender === 'contractor');
        this.inboxMessages = messages.filter(m => m.sender === 'auditor');
        console.log('Loaded sent messages:', this.sentMessages);
        console.log('Loaded inbox messages:', this.inboxMessages);
        this.ngZone.run(() => {
          this.cdr.markForCheck();
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        console.error('Error loading messages:', err);
        this.showToast('Failed to load messages', 'danger');
      }
    });
  }

  isSendDisabled(): boolean {
    const content = this.newMessage?.trim();
    const files = this.fileInput?.nativeElement?.files?.length || 0;
    return !content && !files || !this.selectedAuditorId;
  }

  isProjectSendDisabled(projectId: string): boolean {
    console.log('Checking isProjectSendDisabled for project:', projectId);
    const project = this.projects.find(p => p.id === projectId);
    if (!project || !this.projectFiles[projectId]) {
      console.log('Disabled: No project or no file selected for', projectId);
      return true; // Disable if no project or no file selected
    }

    const tasks = (project.tasks || []).filter(t => t.assignedTo === 'contractor' && t.projectId === projectId);
    const issues = (project.issues || []).filter(i => i.assignedTo === 'contractor' && i.projectId === projectId);

    const hasTasks = tasks.length > 0;
    const hasIssues = issues.length > 0;

    if (!hasTasks && !hasIssues) {
      console.log('Disabled: No tasks or issues for', projectId);
      return true; // Disable if no tasks or issues are assigned
    }

    const allTasksCompleted = hasTasks ? tasks.every(t => t.status === 'completed') : true;
    const allIssuesResolved = hasIssues ? issues.every(i => i.status === 'resolved') : true;

    const isEnabled = allTasksCompleted && allIssuesResolved;
    console.log(`Project ${projectId}: hasTasks=${hasTasks}, hasIssues=${hasIssues}, allTasksCompleted=${allTasksCompleted}, allIssuesResolved=${allIssuesResolved}, isEnabled=${isEnabled}`);
    return !isEnabled; // Enable only if all tasks are completed and all issues are resolved
  }

  async onAuditorChange(): Promise<void> {
    if (this.selectedAuditorId) {
      const auditors = await firstValueFrom(this.auditors$);
      const selectedAuditor = auditors.find(a => a.id === this.selectedAuditorId);
      this.selectedAuditorName = selectedAuditor?.name || 'Unknown Auditor';
      console.log('Selected auditor:', this.selectedAuditorName, 'ID:', this.selectedAuditorId);
    } else {
      this.selectedAuditorName = '';
    }
    this.cdr.detectChanges();
  }

  async sendMessage(content: string): Promise<void> {
    const input = this.fileInput.nativeElement;
    if (!content.trim() && !input.files?.length) {
      await this.showToast('Please enter a message or attach a file!', 'warning');
      return;
    }
    if (!this.selectedAuditorId) {
      await this.showToast('Please select an auditor!', 'warning');
      return;
    }

    const attachments: string[] = [];
    if (input.files?.length) {
      const files = Array.from(input.files);
      for (const file of files) {
        try {
          const url = await firstValueFrom(this.fileUploadService.uploadFile(file));
          attachments.push(url);
        } catch (err) {
          console.error('File upload failed:', err);
          await this.showToast('Failed to upload file', 'danger');
          return;
        }
      }
    }

    const currentUser = this.authService.getCurrentUser();
    const contractorName = this.username;

    this.notificationService.sendNotification({
      message: content,
      recipient: 'auditor',
      sender: 'contractor',
      type: 'message',
      attachments,
      auditorId: this.selectedAuditorId,
      contractorId: currentUser?.id,
      additionalData: { contractorName, recipientAuditorName: this.selectedAuditorName }
    }).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.loadInitialMessages();
          this.showToast('Message sent successfully!', 'success');
        });
      },
      error: (err) => {
        console.error('Failed to send message:', err);
        this.showToast('Failed to send message!', 'danger');
      }
    });

    this.newMessage = '';
    if (this.messageContent?.nativeElement) this.messageContent.nativeElement.value = '';
    if (input) input.value = '';
    this.selectedAuditorId = '';
    this.selectedAuditorName = '';
    this.cdr.detectChanges();
  }

  async uploadDocument(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) {
      await this.showToast('Please select a file!', 'warning');
      return;
    }
    if (!this.selectedAuditorId) {
      await this.showToast('Please select an auditor!', 'warning');
      return;
    }

    const file = input.files[0];
    try {
      const url = await firstValueFrom(this.fileUploadService.uploadFile(file));
      const currentUser = this.authService.getCurrentUser();
      const contractorName = this.username;

      this.notificationService.sendNotification({
        message: `Document uploaded: ${file.name}`,
        recipient: 'auditor',
        sender: 'contractor',
        type: 'message',
        attachments: [url],
        auditorId: this.selectedAuditorId,
        contractorId: currentUser?.id,
        additionalData: { contractorName, recipientAuditorName: this.selectedAuditorName }
      }).subscribe({
        next: () => {
          this.ngZone.run(() => {
            this.loadInitialMessages();
            this.showToast('Document uploaded successfully!', 'success');
          });
        },
        error: (err) => {
          console.error('Failed to upload document:', err);
          this.showToast('Failed to upload document!', 'danger');
        }
      });
    } catch (err) {
      console.error('File upload failed:', err);
      await this.showToast('Failed to upload file', 'danger');
    }

    if (input) input.value = '';
    this.selectedAuditorId = '';
    this.selectedAuditorName = '';
    this.cdr.detectChanges();
  }

  async uploadProjectDocument(event: Event, projectId: string, auditorId: string): Promise<void> {
    const input = event.target as HTMLInputElement;
    this.projectFiles[projectId] = input.files && input.files.length > 0 ? input.files[0] : null;
    this.cdr.detectChanges();
  }

  async sendProjectDocument(projectId: string, auditorId: string): Promise<void> {
    const file = this.projectFiles[projectId];
    if (!file) {
      await this.showToast('Please select a file to upload!', 'warning');
      return;
    }
    if (!auditorId) {
      await this.showToast('No auditor assigned to this project!', 'warning');
      return;
    }

    let attachment: string;
    try {
      attachment = await firstValueFrom(this.fileUploadService.uploadFile(file));
    } catch (err) {
      console.error('File upload failed for project:', projectId, err);
      await this.showToast('Failed to upload file', 'danger');
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    const contractorName = this.username;

    this.notificationService.sendNotification({
      message: `Document sent for project ${projectId}: ${file.name}`,
      recipient: 'auditor',
      sender: 'contractor',
      type: 'document_upload',
      projectId: projectId,
      auditorId: auditorId,
      contractorId: currentUser?.id,
      attachments: [attachment],
      additionalData: { contractorName, projectId }
    }).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.loadInitialMessages();
          this.showToast('Document sent successfully!', 'success');
          this.projectFiles[projectId] = null;
          const input = this.projectFileInputs.find(input => input.nativeElement.id === `project-file-${projectId}`);
          if (input) input.nativeElement.value = '';
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        console.error('Failed to send notification:', err);
        this.showToast('Failed to send document!', 'danger');
      }
    });
  }

  triggerFileUpload(): void {
    if (this.fileInput) {
      this.fileInput.nativeElement.click();
    }
  }

  async navigateToPage(route: string, title: string): Promise<void> {
    await this.router.navigate([route]);
    await this.showToast(`Navigated to ${title}!`, 'success');
  }

  isDocumentApproved(project: Project, documentUrl: string): boolean {
    return project.documentApproval?.[documentUrl] === true && !project.documentRejectionReason?.[documentUrl];
  }

  getDocumentRejectionReason(project: Project, documentUrl: string): string {
    return project.documentRejectionReason?.[documentUrl] || '';
  }
}