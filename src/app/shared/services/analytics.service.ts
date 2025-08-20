import { Injectable, inject } from '@angular/core';
import { Observable, of, switchMap } from 'rxjs';
import { ProjectService } from './project.service';
import { AuthService } from 'src/app/shared/services/auth.service';

export interface AnalyticsData {
  name: string;
  value: number;
}

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private projectService = inject(ProjectService);
  private authService = inject(AuthService);

  constructor() {}

  getProjectAnalytics(): Observable<AnalyticsData[]> {
    return this.projectService.getChartData();
  }

  getPerformanceMetrics(): Observable<{ name: string; value: number }[]> {
    return of([
      { name: 'Projects Completed', value: 10 },
      { name: 'Site Visits', value: 5 },
      { name: 'Issues Resolved', value: 8 }
    ]);
  }

  getUserPerformance(userRole: string): Observable<AnalyticsData[]> {
    const baseData = [
      { name: 'Projects Completed', value: 10 },
      { name: 'Issues Resolved', value: 8 }
    ];
    if (userRole === 'contractor') {
      return of([...baseData, { name: 'Progress Updates', value: 15 }]);
    } else if (userRole === 'auditor') {
      return of([...baseData, { name: 'Site Visits', value: 5 }]);
    }
    return of(baseData);
  }

  getContractorAnalytics(): Observable<AnalyticsData[]> {
    return this.projectService.getProjects().pipe(
      switchMap(projects => {
        const contractorId = this.authService.getCurrentUser()?.id;
        const contractorProjects = projects.filter(p => p.contractorId === contractorId);
        const baseData = [
          { name: 'Projects Assigned', value: contractorProjects.length },
          { name: 'Issues Resolved', value: contractorProjects.reduce((sum, p) => sum + (p.issues?.filter(i => i.status === 'resolved').length || 0), 0) }
        ];
        return of([...baseData, { name: 'Progress Updates', value: contractorProjects.reduce((sum, p) => sum + (p.progress || 0), 0) }]);
      })
    );
  }
}