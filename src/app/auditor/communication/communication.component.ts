import { Component, inject, ViewChild, ElementRef, ChangeDetectorRef, NgZone } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonTextarea, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption } from '@ionic/angular/standalone';
import { NotificationService, Notification } from '../../shared/services/notification.service';
import { Observable, firstValueFrom, map, switchMap, catchError, of } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, chatbubblesOutline, homeOutline, moonOutline, peopleOutline, locationOutline, sendOutline, paperPlaneOutline, attachOutline } from 'ionicons/icons';
import { FileUploadService } from '../../shared/services/file-upload.service';
import { ProjectService, Project, Contractor } from '../../shared/services/project.service';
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

@Component({
  selector: 'app-communication',
  templateUrl: './communication.component.html',
  styleUrls: ['./communication.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, IonTextarea, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption, FormsModule]
})
export class CommunicationComponent {
  private notificationService = inject(NotificationService);
  private toastController = inject(ToastController);
  private router = inject(Router);
  private fileUploadService = inject(FileUploadService);
  private projectService = inject(ProjectService);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);

  username: string = this.notificationService.getCurrentUser()?.username || 'Auditor';
  notifications$: Observable<Notification[]> = this.notificationService.getNotifications('auditor').pipe(
    map(notifications => notifications.filter(n => n.auditorId === this.notificationService.getCurrentUser()?.id && n.type !== 'message')),
    catchError(err => {
      console.error('Error fetching notifications:', err);
      this.showToast('Failed to load notifications', 'danger');
      return of([]);
    })
  );
  unreadCount$: Observable<number> = this.notificationService.getUnreadCount('auditor');
  sentMessages: Message[] = [];
  inboxMessages: Message[] = [];
  newMessage: string = '';
  acceptedContractors$: Observable<Contractor[]> = this.projectService.getAssignedProjects().pipe(
    map(projects => projects.filter(p => p.status === 'accepted' || p.status === 'active')),
    map(projects => [...new Set(projects.map(p => p.contractorId).filter(id => id))]),
    switchMap(contractorIds => this.projectService.getContractors().pipe(
      map(contractors => contractors.filter(c => contractorIds.includes(c.id))),
      catchError(err => {
        console.error('Error fetching contractors:', err);
        this.showToast('Failed to load contractors', 'danger');
        return of([]);
      })
    ))
  );
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/auditor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Audit Monitoring', route: '/auditor/audit-monitoring', icon: 'monitor-outline', color: '#10dc60' },
    { title: 'Communication', route: '/auditor/communication', icon: 'chatbubbles-outline', color: '#ffce00' },
    { title: 'Contractor Management', route: '/auditor/contractor-management', icon: 'people-outline', color: '#f04141' },
    { title: 'Project Review', route: '/auditor/project-review', icon: 'document-text-outline', color: '#7044ff' },
    { title: 'Site Visit', route: '/auditor/site-visit', icon: 'location-outline', color: '#ff6600' },
    { title: 'Submission', route: '/auditor/submission', icon: 'send-outline', color: '#2dd36f' }
  ];
  selectedContractorId: string = '';
  selectedContractorName: string = '';

  @ViewChild('messageContent') messageContent!: ElementRef<HTMLIonTextareaElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  constructor() {
    addIcons({ documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, chatbubblesOutline, homeOutline, moonOutline, peopleOutline, locationOutline, sendOutline, paperPlaneOutline, attachOutline });
    this.loadInitialMessages();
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
    const currentUserId = this.notificationService.getCurrentUser()?.id;
    console.log('Current auditor ID:', currentUserId);
    this.notificationService.getNotifications('auditor').subscribe({
      next: (notifications) => {
        if (!Array.isArray(notifications)) {
          console.error('Notifications data is not an array:', notifications);
          notifications = [];
        }
        console.log('Raw notifications for auditor:', notifications);
        const seenMessageIds = new Set<string>();
        const messages: Message[] = notifications
          .filter(n => n.type === 'message' && (n.auditorId === currentUserId || n.sender === 'auditor'))
          .map(n => ({
            id: n.id,
            message: n.message || '',
            date: n.date ? new Date(n.date) : new Date(),
            sender: n.sender as 'auditor' | 'contractor',
            attachments: Array.isArray(n.attachments) ? n.attachments : [],
            recipientId: n.sender === 'auditor' ? n.contractorId : n.auditorId,
            senderName: n.senderName,
            recipientName: n.sender === 'auditor' ? n.additionalData?.contractorName : n.additionalData?.recipientAuditorName
          }))
          .filter(m => {
            if (seenMessageIds.has(m.id)) return false;
            seenMessageIds.add(m.id);
            return true;
          });
        console.log('Filtered messages:', messages);
        this.sentMessages = messages.filter(m => m.sender === 'auditor');
        this.inboxMessages = messages.filter(m => m.sender === 'contractor');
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

  async onContractorChange(): Promise<void> {
    if (this.selectedContractorId) {
      const contractors = await firstValueFrom(this.acceptedContractors$);
      const selectedContractor = contractors.find(c => c.id === this.selectedContractorId);
      this.selectedContractorName = selectedContractor?.name || 'Unknown Contractor';
      console.log('Selected contractor:', this.selectedContractorName, 'ID:', this.selectedContractorId);
    } else {
      this.selectedContractorName = '';
    }
    this.cdr.detectChanges();
  }

  isSendDisabled(): boolean {
    const content = this.newMessage?.trim();
    const files = this.fileInput?.nativeElement?.files?.length || 0;
    return !content && !files || !this.selectedContractorId;
  }

  async sendMessage(content: string): Promise<void> {
    const input = this.fileInput.nativeElement;
    if (!content.trim() && !input.files?.length) {
      await this.showToast('Please enter a message or attach a file!', 'warning');
      return;
    }
    if (!this.selectedContractorId) {
      await this.showToast('Please select a contractor!', 'warning');
      return;
    }

    const contractors = await firstValueFrom(this.acceptedContractors$);
    const selectedContractor = contractors.find(c => c.id === this.selectedContractorId);
    if (!selectedContractor) {
      console.error('Selected contractor not found:', this.selectedContractorId);
      await this.showToast('Invalid contractor selected!', 'danger');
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

    const currentUser = this.notificationService.getCurrentUser();
    const auditorName = this.username;

    console.log('Sending message to contractor:', {
      contractorId: this.selectedContractorId,
      contractorName: this.selectedContractorName,
      message: content,
      attachments
    });

    this.notificationService.sendNotification({
      message: content,
      recipient: 'contractor',
      sender: 'auditor',
      type: 'message',
      attachments,
      auditorId: currentUser?.id,
      contractorId: this.selectedContractorId,
      additionalData: { auditorName, contractorName: this.selectedContractorName }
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
    this.selectedContractorId = '';
    this.selectedContractorName = '';
    this.cdr.detectChanges();
  }

  async navigateToPage(route: string, title: string): Promise<void> {
    await this.router.navigate([route]);
    await this.showToast(`Navigated to ${title}!`, 'success');
  }
}