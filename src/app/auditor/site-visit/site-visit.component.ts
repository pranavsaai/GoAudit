import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonDatetime, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption } from '@ionic/angular/standalone';
import { ProjectService, Project, Contractor } from '../../shared/services/project.service';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, timer, firstValueFrom } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, locationOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, sendOutline, mapOutline } from 'ionicons/icons';
import { NotificationService } from '../../shared/services/notification.service';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-site-visit',
  templateUrl: './site-visit.component.html',
  styleUrls: ['./site-visit.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, FormsModule, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonDatetime, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonSelect, IonSelectOption]
})
export class SiteVisitComponent {
  private projectService = inject(ProjectService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private notificationService = inject(NotificationService);
  projects$: Observable<Project[]> = this.projectService.getProjects();
  selectedProjectId: string | null = null;
  selectedProject: Project | null = null;
  visitDate: string = new Date().toISOString(); // Current date and time: 06:48 PM IST, July 06, 2025
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/auditor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Audit Monitoring', route: '/auditor/audit-monitoring', icon: 'monitor-outline', color: '#10dc60' },
    { title: 'Communication', route: '/auditor/communication', icon: 'chatbubbles-outline', color: '#ffce00' },
    { title: 'Contractor Management', route: '/auditor/contractor-management', icon: 'people-outline', color: '#f04141' },
    { title: 'Project Review', route: '/auditor/project-review', icon: 'document-text-outline', color: '#7044ff' },
    { title: 'Site Visit', route: '/auditor/site-visit', icon: 'location-outline', color: '#ff6600' },
    { title: 'Submission', route: '/auditor/submission', icon: 'send-outline', color: '#2dd36f' }
  ];

  constructor() {
    addIcons({ documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, locationOutline, homeOutline, moonOutline, chatbubblesOutline, peopleOutline, sendOutline, mapOutline });
    timer(0, 5000).subscribe(() => {
      this.projects$ = this.projectService.getProjects();
      this.loadProjectDetails();
    });
  }

  loadProjectDetails() {
    if (this.selectedProjectId) {
      this.projectService.getProject(this.selectedProjectId).subscribe(project => {
        this.selectedProject = project || null;
      });
    } else {
      this.selectedProject = null;
    }
  }

  async getContractorName(contractorId: string | null | undefined): Promise<string> {
    if (!contractorId) return 'Not Assigned';
    const contractors = await firstValueFrom(this.projectService.getContractors());
    const contractor = contractors.find((c: Contractor) => c.id === contractorId);
    return contractor ? contractor.name : 'Not Assigned';
  }

  async planVisit() {
    if (this.selectedProjectId && this.visitDate && this.selectedProject) {
      this.projectService.planSiteVisit(this.selectedProjectId, this.visitDate).subscribe(async () => {
        const recipient: "client" | "contractor" = this.selectedProject!.contractorId ? "contractor" : "client";
        this.notificationService.sendNotification({
          message: `Site visit planned for ${this.selectedProject!.name} on ${new Date(this.visitDate).toLocaleString()}`,
          recipient: recipient,
          sender: 'auditor',
          type: 'site_visit'
        }).subscribe();
        const toast = await this.toastController.create({
          message: 'Site visit planned successfully!',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        this.loadProjectDetails();
        setTimeout(() => this.router.navigate(['/auditor/audit-monitoring']), 2000);
      });
    } else {
      const toast = await this.toastController.create({
        message: 'Please select a project and visit date!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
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