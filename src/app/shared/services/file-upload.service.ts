import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FileUploadService {
  uploadFile(file: File): Observable<string> {
    // Mock; replace with backend API (e.g., AWS S3)
    if (!file) {
      return throwError(() => new Error('No file provided'));
    }
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      return throwError(() => new Error('Unsupported file type'));
    }
    return of(URL.createObjectURL(file));
  }
}
