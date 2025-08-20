import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, ToastController, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonInput, IonAlert } from '@ionic/angular/standalone';
import { PaymentService, Payment, ReportApproval } from '../../shared/services/payment.service';
import { Observable, catchError, of } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { documentTextOutline, chevronForwardOutline, personOutline, menuOutline, notificationsOutline, cashOutline, homeOutline, eyeOutline, starOutline, addOutline, listOutline, fileTrayFullOutline, downloadOutline } from 'ionicons/icons';
import { FormsModule } from '@angular/forms';

interface NavItem {
  title: string;
  route: string;
  icon: string;
  color: string;
}

interface BudgetData {
  name: string;
  value: number;
}

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonList, IonItem, IonLabel, IonGrid, IonRow, IonCol, NgxChartsModule, CommonModule, IonMenu, IonMenuButton, IonIcon, IonButtons, IonMenuToggle, IonInput, FormsModule]
})
export class PaymentComponent {
  private paymentService = inject(PaymentService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  payments$: Observable<Payment[]> = this.paymentService.getPayments('1').pipe(
    catchError(error => {
      this.showErrorToast('Failed to load payments');
      return of([]);
    })
  );
  reports$: Observable<ReportApproval[]> = this.paymentService.getReports('1').pipe(
    catchError(error => {
      this.showErrorToast('Failed to load reports');
      return of([]);
    })
  );
  budgetData$: Observable<BudgetData[]> = of([
    { name: 'Allocated', value: 75000 },
    { name: 'Spent', value: 25000 },
    { name: 'Remaining', value: 50000 }
  ]); // Sample data
  notificationCount: number = 3;
  navItems: NavItem[] = [
    { title: 'Dashboard', route: '/contractor/dashboard', icon: 'home-outline', color: '#3880ff' },
    { title: 'Project Management', route: '/contractor/project-management', icon: 'document-text-outline', color: '#10dc60' },
    { title: 'Audit Monitoring', route: '/contractor/audit-monitoring', icon: 'eye-outline', color: '#ffce00' },
    { title: 'Payment', route: '/contractor/payment', icon: 'cash-outline', color: '#f04141' },
    { title: 'Profile', route: '/contractor/profile', icon: 'star-outline', color: '#7044ff' },
    { title: 'Project Creation', route: '/contractor/project-creation', icon: 'add-outline', color: '#ff6600' },
    { title: 'Project Details', route: '/contractor/project-details', icon: 'list-outline', color: '#2dd36f' },
    { title: 'Project Overview', route: '/contractor/project-overview', icon: 'file-tray-full-outline', color: '#eb445a' }
  ];
  feedback: string = '';
  isAlertOpen = false;
  alertButtons = [
    {
      text: 'Cancel',
      role: 'cancel',
      handler: () => { this.isAlertOpen = false; }
    },
    {
      text: 'Confirm',
      handler: () => {
        this.approvePaymentConfirmed();
        this.isAlertOpen = false;
      }
    }
  ];

  constructor() {
    addIcons({
      documentTextOutline, chevronForwardOutline, personOutline, menuOutline,
      notificationsOutline, cashOutline, homeOutline, eyeOutline, starOutline,
      addOutline, listOutline, fileTrayFullOutline, downloadOutline
    });
  }

  hasInvoices(payments: Payment[] | null): boolean {
    return !!(payments && payments.some(p => p.invoiceUrl));
  }

  hasPendingReports(reports: ReportApproval[] | null): boolean {
    return !!(reports && reports.some(r => r.status === 'pending'));
  }

  async approvePayment(paymentId: string) {
    this.isAlertOpen = true;
  }

  approvePaymentConfirmed() {
    this.paymentService.approvePayment('1').subscribe(async (payment) => {
      if (payment) {
        await this.showToast('Payment released successfully!', 'success');
      }
    }, async error => {
      await this.showErrorToast(error.message || 'Failed to release payment');
    });
  }

  async rejectPayment(paymentId: string) {
    const payment = await this.paymentService.getPayment(paymentId).toPromise();
    if (payment && payment.status === 'pending') {
      payment.status = 'disputed';
      this.paymentService.updatePayment(payment).subscribe(async () => {
        await this.showToast('Payment marked as disputed!', 'warning');
      }, async error => {
        await this.showErrorToast('Failed to reject payment');
      });
    }
  }

  async downloadInvoice(paymentId: string) {
    const payment = await this.paymentService.getPayment(paymentId).toPromise();
    if (payment?.invoiceUrl) {
      const toast = await this.toastController.create({
        message: 'Downloading invoice...',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
      window.open(payment.invoiceUrl, '_blank');
    } else {
      await this.showErrorToast('No invoice available');
    }
  }

  async approveReport(reportId: string) {
    this.paymentService.approveReport(reportId).subscribe(async (report) => {
      if (report) {
        await this.showToast('Report approved!', 'success');
      }
    }, async error => {
      await this.showErrorToast('Failed to approve report');
    });
  }

  async rejectReport(reportId: string) {
    if (!this.feedback || this.feedback.length > 500) {
      await this.showErrorToast('Feedback is required and must be under 500 characters');
      return;
    }
    this.paymentService.rejectReport(reportId, this.feedback).subscribe(async (report) => {
      if (report) {
        this.feedback = '';
        await this.showToast('Report rejected with feedback!', 'danger');
      }
    }, async error => {
      await this.showErrorToast('Failed to reject report');
    });
  }

  async requestRevision(reportId: string) {
    if (!this.feedback || this.feedback.length > 500) {
      await this.showErrorToast('Feedback is required and must be under 500 characters');
      return;
    }
    this.paymentService.requestRevision(reportId, this.feedback).subscribe(async (report) => {
      if (report) {
        this.feedback = '';
        await this.showToast('Revision requested with feedback!', 'warning');
      }
    }, async error => {
      await this.showErrorToast('Failed to request revision');
    });
  }

  async navigateToPage(route: string, title: string) {
    try {
      await this.router.navigate([route]);
      await this.showToast(`Navigated to ${title}!`, 'success');
    } catch (error) {
      await this.showErrorToast('Navigation failed');
    }
  }

  async openNotifications() {
    try {
      await this.router.navigate(['/contractor/notifications']);
      await this.showToast('Navigated to notifications!', 'success');
    } catch (error) {
      await this.showErrorToast('Navigation failed');
    }
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color
    });
    await toast.present();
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