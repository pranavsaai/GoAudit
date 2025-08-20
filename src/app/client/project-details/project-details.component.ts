import { Component, inject } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent,
  IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton,
  IonIcon, IonButtons, IonMenuToggle, IonButton, IonProgressBar
} from '@ionic/angular/standalone';
import { ProjectService, Project, Contractor, Auditor } from '../../shared/services/project.service';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, map, of, switchMap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import {
  documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline,
  listOutline, homeOutline, eyeOutline, cashOutline, starOutline, addOutline, fileTrayFullOutline, arrowBackOutline
} from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-project-details',
  templateUrl: './project-details.component.html',
  styleUrls: ['./project-details.component.scss'],
  standalone: true,
  imports: [
    IonButton, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle,
    IonCardContent, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, CommonModule, IonMenu,
    IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonProgressBar
  ]
})
export class ProjectDetailsComponent {
  private projectService = inject(ProjectService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private projectsSubject = new BehaviorSubject<Project[]>([]);
  projects$: Observable<Project[]> = this.projectsSubject.asObservable();

  project$: Observable<Project | undefined>;
  private projectDetails?: Project; // Stores the latest project object

  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/client/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Management', route: '/client/project-management', icon: 'document-text-outline', color: '#10dc60' },
    { title: 'Audit Monitoring', route: '/client/audit-monitoring', icon: 'eye-outline', color: '#ffce00' },
    { title: 'Payment', route: '/client/payment', icon: 'cash-outline', color: '#f04141' },
    { title: 'Profile', route: '/client/profile', icon: 'star-outline', color: '#7044ff' },
    { title: 'Project Creation', route: '/client/project-creation', icon: 'add-outline', color: '#ff6600' },
    { title: 'Project Details', route: '/client/project-details', icon: 'list-outline', color: '#2dd36f' },
    { title: 'Project Overview', route: '/client/project-overview', icon: 'file-tray-full-outline', color: '#eb445a' }
  ];

  constructor() {
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, listOutline, homeOutline, eyeOutline, cashOutline,
      starOutline, addOutline, fileTrayFullOutline, arrowBackOutline
    });

    const projectId = this.route.snapshot.paramMap.get('id') || '';

    this.project$ = this.projectService.getProject(projectId).pipe(
      switchMap((project: Project | undefined) =>
        this.projectService.getLoggedInAuditors().pipe(
          map(auditors => {
            if (project?.auditorId) {
              const auditor = auditors.find(a => a.id === project.auditorId);
              project.auditorName = auditor?.username || 'None';
            }
            return project;
          }),
          switchMap(projectWithAuditor =>
            this.projectService.getContractors().pipe(
              map(contractors => {
                if (projectWithAuditor?.contractorId) {
                  const contractor = contractors.find(c => c.id === projectWithAuditor.contractorId);
                  projectWithAuditor.contractorName = contractor?.name || 'Unknown';
                }
                return projectWithAuditor;
              })
            )
          )
        )
      ),
      catchError((error: any) => {
        this.showErrorToast('Failed to load project details');
        return of(undefined);
      })
    );

    // Subscribe and store project for internal usage
    this.project$.subscribe(project => {
      this.projectDetails = project;
    });
  }

  getAuditorName(auditorId: string): string {
    const projects = this.projectsSubject.getValue();
    const project = projects.find(p => p.auditorId === auditorId);
    if (project && (project.status === 'accepted' || project.status === 'active')) {
      return project.auditorName ?? 'None'; // Use nullish coalescing to handle undefined
    }
    return 'None';
  }

  getContractorName(contractorId: string | undefined): string {
    return this.projectDetails?.contractorName || 'Unknown';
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

  async goBackToOverview() {
    try {
      await this.router.navigate(['/client/project-overview']);
      const toast = await this.toastController.create({
        message: 'Returned to Project Overview!',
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