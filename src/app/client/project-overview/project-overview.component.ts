import { Component, ElementRef, inject, ViewChild, OnDestroy, AfterViewInit } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonProgressBar } from '@ionic/angular/standalone';
import { ProjectService, Project, Issue, Contractor, Auditor } from '../../shared/services/project.service';
import { Observable, BehaviorSubject, switchMap, map, firstValueFrom } from 'rxjs';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Chart } from 'chart.js/auto';
import { addIcons } from 'ionicons';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, fileTrayFullOutline, homeOutline, eyeOutline, cashOutline, starOutline, addOutline, listOutline } from 'ionicons/icons';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface ChartDataItem {
  name: string;
  value: number;
}

@Component({
  selector: 'app-project-overview',
  templateUrl: './project-overview.component.html',
  styleUrls: ['./project-overview.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonProgressBar]
})
export class ProjectOverviewComponent implements AfterViewInit, OnDestroy {
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private route = inject(ActivatedRoute);
  private projectsSubject = new BehaviorSubject<Project[]>([]);
  projects$: Observable<Project[]> = this.projectsSubject.asObservable();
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

  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | undefined;

  constructor() {
    this.loadProjects();
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, fileTrayFullOutline, homeOutline, eyeOutline, cashOutline,
      starOutline, addOutline, listOutline
    });
  }

  private loadProjects() {
    this.projectService.getProjects().pipe(
      switchMap(projects => this.projectService.getLoggedInAuditors().pipe(
        map(auditors => projects.map(p => {
          if (p.auditorId) {
            const auditor = auditors.find(a => a.id === p.auditorId);
            p.auditorName = auditor ? auditor.username : 'None';
          }
          return p;
        })),
        switchMap(projectsWithAuditors => this.projectService.getContractors().pipe(
          map(contractors => projectsWithAuditors.map(p => {
            if (p.contractorId) {
              const contractor = contractors.find(c => c.id === p.contractorId);
              p.contractorName = contractor ? contractor.name : 'Unknown';
            }
            return p;
          }))
        ))
      ))
    ).subscribe(projects => {
      const projectId = this.route.snapshot.queryParamMap.get('projectId');
      if (projectId) {
        const project = projects.find(p => p.id === projectId);
        if (project) {
          this.projectsSubject.next([project]);
        } else {
          this.projectsSubject.next(projects);
        }
      } else {
        this.projectsSubject.next(projects);
      }
      this.updateChart();
    });
  }

  ngAfterViewInit() {
    this.updateChart();
  }

  ngOnDestroy() {
    if (this.chart) {
      this.chart.destroy();
    }
  }

  private updateChart() {
    if (!this.chartCanvas) {
      console.warn('Chart canvas is not available yet.');
      return;
    }

    if (this.chart) {
      this.chart.destroy();
    }
    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.projectService.getChartData().subscribe((chartData: ChartDataItem[]) => {
      const labels = chartData.map(item => item.name);
      const data = chartData.map(item => item.value);

      this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{
            label: 'Project Status Distribution',
            data: data,
            backgroundColor: [
              'rgba(16, 220, 96, 0.6)', // Active (green)
              'rgba(255, 206, 0, 0.6)', // Accepted (yellow)
              'rgba(255, 71, 87, 0.6)'  // Pending (red)
            ],
            borderColor: [
              'rgba(16, 220, 96, 1)',
              'rgba(255, 206, 0, 1)',
              'rgba(255, 71, 87, 1)'
            ],
            borderWidth: 1
          }]
        },
        options: {
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: 'Count' }
            }
          },
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: (context) => {
                  const label = context.dataset.label || '';
                  const value = context.raw as number;
                  return `${label}: ${value}`;
                }
              }
            }
          }
        }
      });
    });
  }

  async deleteProject(projectId: string) {
    const success = await firstValueFrom(this.projectService.deleteProject(projectId));
    if (success) {
      const toast = await this.toastController.create({
        message: 'Project deleted successfully!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      this.loadProjects();
      setTimeout(() => this.router.navigate(['/client/project-creation']), 2000);
    } else {
      const toast = await this.toastController.create({
        message: 'Cannot delete non-pending project!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  viewDetails(projectId: string) {
    this.router.navigate([`/client/project-details`, projectId]);
  }

  getIssueCount(project: Project): number {
    return project.issues?.filter(issue => issue.status === 'open').length || 0;
  }

  getAuditorName(auditorId: string): string {
    const projects = this.projectsSubject.getValue();
    const project = projects.find(p => p.auditorId === auditorId);
    if (project && (project.status === 'accepted' || project.status === 'active')) {
      return project.auditorName || 'None';
    }
    return 'None';
  }

  getContractorName(contractorId: string): string {
    let contractorName = 'Unknown';
    this.projectsSubject.getValue().forEach(p => {
      if (p.contractorId === contractorId) {
        contractorName = p.contractorName || 'Unknown';
      }
    });
    return contractorName;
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