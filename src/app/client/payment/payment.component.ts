import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonInput, IonModal } from '@ionic/angular/standalone';
import { PaymentService, Payment } from '../../shared/services/payment.service';
import { Observable, catchError, of } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { addIcons } from 'ionicons';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, cashOutline, homeOutline, eyeOutline, starOutline, addOutline, listOutline, fileTrayFullOutline } from 'ionicons/icons';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface Project {
  id: string;
  status: string;
}

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, NgxChartsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonInput, IonModal, ReactiveFormsModule]
})
export class PaymentComponent {
  private paymentService = inject(PaymentService);
  private toastController = inject(ToastController);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  payments$: Observable<Payment[]> = this.paymentService.getPayments('1').pipe(
    catchError(error => {
      this.showErrorToast('Failed to load payments');
      return of([]);
    })
  );
  projects: Project[] = [];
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
  paymentForm: FormGroup;
  isModalOpen = false;
  selectedPaymentId: string | null = null;

  budgetData = [
    { name: 'Spent', value: 0 },
    { name: 'Remaining', value: 50000 }
  ];

  constructor() {
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, cashOutline, homeOutline, eyeOutline, starOutline,
      addOutline, listOutline, fileTrayFullOutline
    });
    this.paymentForm = this.fb.group({
      amount: ['', [Validators.required, Validators.min(0.01)]],
      contractorId: ['', Validators.required]
    });
    this.loadProjects();
    this.updateBudgetData();
  }

  private loadProjects() {
    this.projects = [
      { id: 'p1', status: 'completed' },
      { id: 'p2', status: 'in-progress' }
    ];
  }

  updateBudgetData() {
    this.paymentService.getBudgetData('1', 50000).subscribe(data => {
      this.budgetData = data;
    });
  }

  async approvePayment(paymentId: string) {
    this.selectedPaymentId = paymentId;
    const payments = await this.payments$.toPromise();
    const payment = payments?.find(p => p.id === paymentId);
    if (payment && this.isProjectCompleted(payment.projectId)) {
      this.paymentForm.patchValue({
        amount: payment.amount,
        contractorId: payment.contractorId || ''
      });
      this.isModalOpen = true;
    } else {
      const toast = await this.toastController.create({
        message: 'Payment can only be approved for completed projects!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  isProjectCompleted(projectId: string): boolean {
    return this.projects.some(p => p.id === projectId && p.status === 'completed');
  }

  async confirmPayment() {
    if (this.paymentForm.valid && this.selectedPaymentId) {
      const { amount, contractorId } = this.paymentForm.value;
      this.paymentService.approvePayment(this.selectedPaymentId, amount, contractorId).subscribe({
        next: async (payment) => {
          if (payment) {
            this.paymentService.releasePayment(this.selectedPaymentId!).subscribe({
              next: async () => {
                const toast = await this.toastController.create({
                  message: 'Payment approved and released successfully!',
                  duration: 2000,
                  color: 'success'
                });
                await toast.present();
                this.isModalOpen = false;
                this.paymentForm.reset();
                this.selectedPaymentId = null;
                this.payments$ = this.paymentService.getPayments('1');
                this.updateBudgetData();
              },
              error: (error) => this.showErrorToast('Failed to release payment: ' + error.message)
            });
          }
        },
        error: (error) => this.showErrorToast('Failed to approve payment: ' + error.message)
      });
    } else {
      const toast = await this.toastController.create({
        message: 'Please enter valid amount and contractor ID!',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
    }
  }

  async releasePayment(paymentId: string) {
    this.paymentService.releasePayment(paymentId).subscribe({
      next: async () => {
        const toast = await this.toastController.create({
          message: 'Payment released successfully!',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        this.payments$ = this.paymentService.getPayments('1');
        this.updateBudgetData();
      },
      error: (error) => this.showErrorToast('Failed to release payment: ' + error.message)
    });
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

  closeModal() {
    this.isModalOpen = false;
    this.selectedPaymentId = null;
    this.paymentForm.reset();
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'pending': return 'warning';
      case 'approved': return 'success';
      case 'released': return 'primary';
      case 'disputed': return 'danger';
      default: return 'medium';
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
}