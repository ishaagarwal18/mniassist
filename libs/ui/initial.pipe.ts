import { Pipe, PipeTransform } from '@angular/core';
import { initial } from '@autoreach/core/util/format';

/** The one letter shown in a round avatar: `{{ contact.name | arInitial }}`. Whole letters only, so an emoji never shows as "�". */
@Pipe({ name: 'arInitial' })
export class ArInitial implements PipeTransform {
  transform(name: string | null | undefined, fallback = ''): string {
    return initial(name) || fallback;
  }
}
