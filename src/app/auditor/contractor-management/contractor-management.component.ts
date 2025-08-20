import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonSelect, IonSelectOption, IonIcon, IonSpinner, ToastController, IonAccordionGroup, IonAccordion } from '@ionic/angular/standalone';
import { ProjectService, Project, Contractor } from '../../shared/services/project.service';
import { Observable, of, from } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { chevronDownOutline, chevronUpOutline, chevronForwardOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-contractor-management',
  templateUrl: './contractor-management.component.html',
  styleUrls: ['./contractor-management.component.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonButton,
    IonList,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonIcon,
    IonSpinner,
    IonAccordionGroup,
    IonAccordion,
    CommonModule,
    FormsModule
]
})
export class ContractorManagementComponent {
  private projectService = inject(ProjectService);
  private toastController = inject(ToastController);
  projects$: Observable<Project[]> = this.projectService.getAssignedProjects().pipe(
    map(projects => projects.filter(project => (project.status === 'accepted' || project.status === 'active')))
  );
  loggedInContractors$: Observable<Contractor[]> = this.projectService.getContractors().pipe(
    tap(contractors => console.log('Fetched contractors:', contractors))
  );
  selectedContractors: { [key: string]: string } = {};
  isAssigning: { [key: string]: boolean } = {};
  expandedProjects: { [key: string]: boolean } = {};

  constructor() {
    addIcons({chevronForwardOutline,chevronDownOutline,chevronUpOutline});
  }

  toggleProjectDetails(projectId: string): void {
    this.expandedProjects[projectId] = !this.expandedProjects[projectId];
  }

  async assignContractor(projectId: string): Promise<void> {
    if (!this.selectedContractors[projectId]) {
      await this.showToast('Please select a contractor!', 'warning');
      return;
    }

    this.isAssigning[projectId] = true;
    try {
      await firstValueFrom(this.projectService.assignContractor(projectId, this.selectedContractors[projectId]));
      await this.showToast('Contractor assigned successfully!', 'success');
      // Reset selected contractor for this project
      this.selectedContractors[projectId] = '';
    } catch (error) {
      console.error('Error assigning contractor:', error);
      await this.showToast('Error assigning contractor. Please try again.', 'danger');
    } finally {
      this.isAssigning[projectId] = false;
    }
  }

  isChooseButtonDisabled(project: Project): boolean {
    return (
      !this.selectedContractors[project.id] ||
      project.status === 'active' ||
      !!project.contractorId ||
      this.isAssigning[project.id]
    );
  }

  getContractorName(contractorId: string | null | undefined): Observable<string> {
    if (!contractorId) {
      console.log('No contractorId provided, returning Not Assigned');
      return of('Not Assigned');
    }
    return this.loggedInContractors$.pipe(
      map(contractors => {
        const contractor = contractors.find(c => c.id === contractorId);
        if (!contractor) {
          console.warn(`Contractor with ID ${contractorId} not found in loggedInContractors$`);
          return 'Not Assigned';
        }
        return contractor.name;
      })
    );
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color
    });
    await toast.present();
  }
}