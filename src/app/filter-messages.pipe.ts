import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filterMessages',
  standalone: true
})
export class FilterMessagesPipe implements PipeTransform {
  transform(messages: any[], sender: string): any[] {
    return messages.filter(msg => msg.sender === sender);
  }
}