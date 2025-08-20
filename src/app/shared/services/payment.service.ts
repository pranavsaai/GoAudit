import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Payment {
  id: string;
  projectId: string;
  amount: number;
  status: 'pending' | 'approved' | 'released' | 'disputed';
  invoiceUrl?: string;
  date?: string;
  milestone?: string;
  approvedAmount?: number;
  contractorId?: string;
}

export interface ReportApproval {
  id: string;
  projectId: string;
  type: 'audit' | 'deliverable';
  status: 'pending' | 'approved' | 'rejected' | 'revision-requested';
  feedback?: string;
  date: string;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private paymentsKey = 'goAuditPayments';
  private reportsKey = 'goAuditReports';
  private payments: Payment[] = this.loadPayments();
  private reports: ReportApproval[] = this.loadReports();

  constructor() {
    if (this.payments.length === 0) {
      this.initializeSampleData();
    }
  }

  private initializeSampleData(): void {
    const samplePayments: Payment[] = [
      {
        id: 'pay-001',
        projectId: '1',
        amount: 5000,
        status: 'pending',
        date: '2025-07-01',
        milestone: 'Milestone1',
        contractorId: 'contractor-001'
      },
      {
        id: 'pay-002',
        projectId: '1',
        amount: 3000,
        status: 'approved',
        approvedAmount: 2800,
        date: '2025-07-02',
        milestone: 'Milestone1',
        contractorId: 'contractor-002'
      },
      {
        id: 'pay-003',
        projectId: '1',
        amount: 7500,
        status: 'released',
        approvedAmount: 7500,
        date: '2025-07-03',
        milestone: 'Milestone1',
        contractorId: 'contractor-003'
      }
    ];
    this.payments = samplePayments;
    this.savePayments();
  }

  private loadPayments(): Payment[] {
    try {
      const savedPayments = localStorage.getItem(this.paymentsKey);
      return savedPayments ? JSON.parse(savedPayments) : [];
    } catch (error) {
      console.error('Error loading payments from localStorage:', error);
      return [];
    }
  }

  private savePayments(): void {
    try {
      localStorage.setItem(this.paymentsKey, JSON.stringify(this.payments));
    } catch (error) {
      console.error('Error saving payments to localStorage:', error);
    }
  }

  private loadReports(): ReportApproval[] {
    try {
      const savedReports = localStorage.getItem(this.reportsKey);
      return savedReports ? JSON.parse(savedReports) : [];
    } catch (error) {
      console.error('Error loading reports from localStorage:', error);
      return [];
    }
  }

  private saveReports(): void {
    try {
      localStorage.setItem(this.reportsKey, JSON.stringify(this.reports));
    } catch (error) {
      console.error('Error saving reports to localStorage:', error);
    }
  }

  getPayments(projectId: string): Observable<Payment[]> {
    return of(this.payments.filter(p => p.projectId === projectId));
  }

  getPayment(paymentId: string): Observable<Payment | undefined> {
    return of(this.payments.find(p => p.id === paymentId));
  }

  generateInvoice(paymentId: string): Observable<string> {
    console.log(`Generating invoice for payment ${paymentId}`);
    const invoiceUrl = `https://example.com/invoices/${paymentId}.pdf`;
    const payment = this.payments.find(p => p.id === paymentId);
    if (payment) {
      payment.invoiceUrl = invoiceUrl;
      this.savePayments();
    }
    return of(invoiceUrl);
  }

  createPayment(payment: Payment): Observable<Payment> {
    if (!payment.amount || payment.amount <= 0) {
      return throwError(() => new Error('Amount must be positive'));
    }
    if (!payment.projectId) {
      return throwError(() => new Error('Project ID is required'));
    }
    const newPayment: Payment = { 
      ...payment, 
      id: this.generateUniqueId(), 
      status: payment.status || 'pending', 
      date: payment.date || new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0]
    };
    this.payments.push(newPayment);
    this.savePayments();
    return of(newPayment);
  }

  updatePayment(payment: Payment): Observable<void> {
    const index = this.payments.findIndex(p => p.id === payment.id);
    if (index !== -1) {
      if (!['pending', 'approved', 'released', 'disputed'].includes(payment.status)) {
        return throwError(() => new Error('Invalid payment status'));
      }
      this.payments[index] = { ...payment };
      this.savePayments();
    } else {
      return throwError(() => new Error('Payment not found'));
    }
    return of(void 0);
  }

  approvePayment(paymentId: string): Observable<Payment | undefined>;
  approvePayment(paymentId: string, amount: number, contractorId: string): Observable<Payment | undefined>;
  approvePayment(paymentId: string, amount?: number, contractorId?: string): Observable<Payment | undefined> {
    const payment = this.payments.find(p => p.id === paymentId);
    if (!payment) {
      return throwError(() => new Error('Payment not found'));
    }
    if (payment.status !== 'pending') {
      return throwError(() => new Error('Payment can only be approved if it is pending'));
    }
    try {
      if (amount !== undefined && contractorId !== undefined) {
        if (!this.validateMilestone(payment.milestone)) {
          return throwError(() => new Error('Invalid milestone'));
        }
        if (amount <= 0) {
          return throwError(() => new Error('Amount must be positive'));
        }
        if (!contractorId.trim()) {
          return throwError(() => new Error('Contractor ID is required'));
        }
        payment.status = 'approved';
        payment.approvedAmount = amount;
        payment.contractorId = contractorId;
        payment.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
      } else {
        if (!this.validateMilestone(payment.milestone)) {
          return throwError(() => new Error('Invalid milestone'));
        }
        payment.status = 'approved';
        payment.approvedAmount = payment.amount;
        payment.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
      }
      this.savePayments();
      return of({ ...payment });
    } catch (error) {
      return throwError(() => error);
    }
  }

  releasePayment(paymentId: string): Observable<Payment | undefined> {
    const payment = this.payments.find(p => p.id === paymentId);
    if (!payment) {
      return throwError(() => new Error('Payment not found'));
    }
    if (payment.status !== 'approved') {
      return throwError(() => new Error('Payment can only be released if it is approved'));
    }
    payment.status = 'released';
    payment.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
    this.savePayments();
    return of({ ...payment });
  }

  rejectPayment(paymentId: string, reason?: string): Observable<Payment | undefined> {
    const payment = this.payments.find(p => p.id === paymentId);
    if (!payment) {
      return throwError(() => new Error('Payment not found'));
    }
    if (payment.status !== 'pending') {
      return throwError(() => new Error('Payment can only be rejected if it is pending'));
    }
    payment.status = 'disputed';
    payment.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
    this.savePayments();
    return of({ ...payment });
  }

  getReports(projectId: string): Observable<ReportApproval[]> {
    return of(this.reports.filter(r => r.projectId === projectId));
  }

  createReport(report: ReportApproval): Observable<ReportApproval> {
    const newReport: ReportApproval = { 
      ...report, 
      id: this.generateUniqueId(), 
      date: new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0], 
      status: 'pending' 
    };
    this.reports.push(newReport);
    this.saveReports();
    return of(newReport);
  }

  updateReport(report: ReportApproval): Observable<void> {
    const index = this.reports.findIndex(r => r.id === report.id);
    if (index !== -1) {
      this.reports[index] = { ...report };
      this.saveReports();
    } else {
      return throwError(() => new Error('Report not found'));
    }
    return of(void 0);
  }

  approveReport(reportId: string): Observable<ReportApproval | undefined> {
    const report = this.reports.find(r => r.id === reportId);
    if (!report) {
      return throwError(() => new Error('Report not found'));
    }
    if (report.status !== 'pending') {
      return throwError(() => new Error('Report can only be approved if it is pending'));
    }
    report.status = 'approved';
    report.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
    this.saveReports();
    return of({ ...report });
  }

  rejectReport(reportId: string, feedback: string): Observable<ReportApproval | undefined> {
    const report = this.reports.find(r => r.id === reportId);
    if (!report) {
      return throwError(() => new Error('Report not found'));
    }
    if (report.status !== 'pending') {
      return throwError(() => new Error('Report can only be rejected if it is pending'));
    }
    report.status = 'rejected';
    report.feedback = feedback;
    report.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
    this.saveReports();
    return of({ ...report });
  }

  requestRevision(reportId: string, feedback: string): Observable<ReportApproval | undefined> {
    const report = this.reports.find(r => r.id === reportId);
    if (!report) {
      return throwError(() => new Error('Report not found'));
    }
    if (report.status !== 'pending') {
      return throwError(() => new Error('Revision can only be requested if report is pending'));
    }
    report.status = 'revision-requested';
    report.feedback = feedback;
    report.date = new Date('2025-07-04T14:08:00+05:30').toISOString().split('T')[0];
    this.saveReports();
    return of({ ...report });
  }

  getBudgetData(projectId: string, totalBudget: number): Observable<{ name: string; value: number }[]> {
    return this.getPayments(projectId).pipe(
      map(payments => {
        const spent = payments.reduce((sum, p) => sum + (p.status === 'approved' || p.status === 'released' ? (p.approvedAmount || p.amount) : 0), 0);
        return [
          { name: 'Spent', value: spent },
          { name: 'Remaining', value: Math.max(0, totalBudget - spent) }
        ];
      })
    );
  }

  getPaymentStats(projectId: string): Observable<{
    total: number;
    pending: number;
    approved: number;
    released: number;
    disputed: number;
  }> {
    return this.getPayments(projectId).pipe(
      map(payments => ({
        total: payments.length,
        pending: payments.filter(p => p.status === 'pending').length,
        approved: payments.filter(p => p.status === 'approved').length,
        released: payments.filter(p => p.status === 'released').length,
        disputed: payments.filter(p => p.status === 'disputed').length
      }))
    );
  }

  private validateMilestone(milestone?: string): boolean {
    return !!milestone && milestone.trim().length > 0;
  }

  private generateUniqueId(): string {
    return 'id-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  clearAllData(): void {
    this.payments = [];
    this.reports = [];
    localStorage.removeItem(this.paymentsKey);
    localStorage.removeItem(this.reportsKey);
  }
}