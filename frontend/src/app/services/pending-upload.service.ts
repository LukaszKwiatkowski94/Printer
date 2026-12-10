import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PendingUploadService {
  private pendingFile: File | null = null;

  set(file: File): void {
    this.pendingFile = file;
  }

  consume(): File | null {
    const file = this.pendingFile;
    this.pendingFile = null;
    return file;
  }
}