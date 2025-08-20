import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle } from '@ionic/angular/standalone';
import { ProjectService, Project } from '../../shared/services/project.service';
import { NotificationService, Notification } from '../../shared/services/notification.service';
import { AnalyticsService, AnalyticsData } from '../../shared/services/analytics.service';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { map, Observable, switchMap, timer } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from 'src/app/shared/services/auth.service';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, documentTextOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, locationOutline, sendOutline, folderOutline, eyeOutline, trashOutline, addOutline, analyticsOutline, alertCircleOutline, checkmarkDoneOutline, closeOutline, cashOutline, pencilOutline, logOutOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-contractor-dashboard',
  templateUrl: './contractor-dashboard.component.html',
  styleUrls: ['./contractor-dashboard.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, NgxChartsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle]
})
export class ContractorDashboardComponent {
  private projectService = inject(ProjectService);
  private notificationService = inject(NotificationService);
  private analyticsService = inject(AnalyticsService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private authService = inject(AuthService);
  username = this.authService.getUsername();
  unreadCount$ = this.notificationService.getUnreadCount('contractor');
  projects$ = this.projectService.getProjects().pipe(
    map(projects => {
      const filtered = projects.filter(p => p.contractorId === this.authService.getCurrentUser()?.id && p.status === 'active');
      const hasLoggedMissingAuditor = new Set<string>();
      filtered.forEach(project => {
        if (!project.auditorName && !hasLoggedMissingAuditor.has(project.id)) {
          console.warn(`Auditor not assigned for project ${project.name} (ID: ${project.id})`);
          hasLoggedMissingAuditor.add(project.id);
        }
      });
      return filtered.filter(p => p.auditorName);
    })
  );
  notifications$ = this.notificationService.getNotifications('contractor').pipe(
    map(notifications => notifications.filter(n => n.sender !== 'contractor' && n.contractorId === this.authService.getCurrentUser()?.id))
  );
  chartData$ = this.projects$.pipe(
    switchMap(projects => this.analyticsService.getContractorAnalytics())
  );

  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/contractor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Acceptance', route: '/contractor/project-acceptance', icon: 'document-text-outline', color: '#ff9800' },
    { title: 'Work Progress', route: '/contractor/work-progress', icon: 'send-outline', color: '#2196f3' },
    { title: 'Communication', route: '/contractor/communication', icon: 'chatbubbles-outline', color: '#4caf50' },
    { title: 'Payment', route: '/contractor/payment', icon: 'cash-outline', color: '#8bc34a' }
  ];

  constructor() {
    addIcons({ hammerOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, documentTextOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, locationOutline, sendOutline, folderOutline, eyeOutline, trashOutline, addOutline, analyticsOutline, alertCircleOutline, checkmarkDoneOutline, closeOutline, cashOutline, pencilOutline, logOutOutline });
    timer(0, 5000).subscribe(() => {
      this.projects$ = this.projectService.getProjects().pipe(
        map(projects => {
          const filtered = projects.filter(p => p.contractorId === this.authService.getCurrentUser()?.id && p.status === 'active');
          const hasLoggedMissingAuditor = new Set<string>();
          filtered.forEach(project => {
            if (!project.auditorName && !hasLoggedMissingAuditor.has(project.id)) {
              console.warn(`Auditor not assigned for project ${project.name} (ID: ${project.id})`);
              hasLoggedMissingAuditor.add(project.id);
            }
          });
          return filtered.filter(p => p.auditorName);
        })
      );
      this.notifications$ = this.notificationService.getNotifications('contractor').pipe(
        map(notifications => notifications.filter(n => n.sender !== 'contractor' && n.contractorId === this.authService.getCurrentUser()?.id))
      );
      this.chartData$ = this.projects$.pipe(
        switchMap(projects => this.analyticsService.getContractorAnalytics())
      );
    });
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

  async navigateToProjectAcceptance() {
    await this.router.navigate(['/contractor/project-acceptance']);
    const toast = await this.toastController.create({
      message: 'Navigated to Project Acceptance!',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async navigateToWorkProgress() {
    await this.router.navigate(['/contractor/work-progress']);
    const toast = await this.toastController.create({
      message: 'Navigated to Work Progress!',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async navigateToPayment() {
    await this.router.navigate(['/contractor/payment']);
    const toast = await this.toastController.create({
      message: 'Navigated to Payment!',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async logout() {
    this.authService.logout();
    await this.router.navigate(['/auth/login']);
  }
}