import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonDatetime, IonInput } from '@ionic/angular/standalone';
import { ProjectService, Project } from '../../shared/services/project.service';
import { Observable, timer, firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, downloadOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, locationOutline, sendOutline, calendarOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-project-review',
  templateUrl: './project-review.component.html',
  styleUrls: ['./project-review.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonDatetime, IonInput, FormsModule]
})
export class ProjectReviewComponent {
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  projects$: Observable<Project[]> = this.projectService.getAssignedProjects();
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/auditor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Audit Monitoring', route: '/auditor/audit-monitoring', icon: 'monitor-outline', color: '#10dc60' },
    { title: 'Communication', route: '/auditor/communication', icon: 'chatbubbles-outline', color: '#ffce00' },
    { title: 'Contractor Management', route: '/auditor/contractor-management', icon: 'people-outline', color: '#f04141' },
    { title: 'Project Review', route: '/auditor/project-review', icon: 'document-text-outline', color: '#7044ff' },
    { title: 'Site Visit', route: '/auditor/site-visit', icon: 'location-outline', color: '#ff6600' },
    { title: 'Submission', route: '/auditor/submission', icon: 'send-outline', color: '#2dd36f' }
  ];
  rejectionReasons: { [key: string]: string } = {};
  siteVisitDates: { [key: string]: string } = {};

  constructor() {
    addIcons({ documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, downloadOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, locationOutline, sendOutline, calendarOutline });
    timer(0, 5000).subscribe(() => {
      this.projects$ = this.projectService.getAssignedProjects();
    });
  }

  async acceptProject(projectId: string) {
    const project = await firstValueFrom(this.projectService.getProject(projectId));
    if (project && project.status === 'pending') {
      project.status = 'accepted';
      this.projectService.updateProject(project).subscribe(async () => {
        const toast = await this.toastController.create({
          message: 'Project accepted successfully!',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        setTimeout(() => this.router.navigate(['/auditor/contractor-management']), 2000);
      });
    } else if (project && project.status !== 'pending') {
      const toast = await this.toastController.create({
        message: 'Project already accepted or rejected!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  async rejectProject(projectId: string) {
    const project = await firstValueFrom(this.projectService.getProject(projectId));
    if (project && project.status === 'pending') {
      const reason = this.rejectionReasons[projectId] || 'No reason provided';
      this.projectService.deleteProject(projectId).subscribe(async (success) => {
        if (success) {
          const toast = await this.toastController.create({
            message: `Project rejected successfully! Reason: ${reason}`,
            duration: 2000,
            color: 'success'
          });
          await toast.present();
          setTimeout(() => this.router.navigate(['/auditor/project-review']), 2000);
        }
      });
    } else {
      const toast = await this.toastController.create({
        message: 'Cannot reject accepted project!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  planSiteVisit(projectId: string) {
    const date = this.siteVisitDates[projectId] || new Date().toISOString();
    this.router.navigate([`/auditor/site-visit/${projectId}`], { queryParams: { date } }).then(async () => {
      const toast = await this.toastController.create({
        message: 'Navigating to Site Visit Planning!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    });
  }

  downloadDocument(documentUrl: string) {
    window.open(documentUrl, '_blank');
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
}