import { Validators } from '@angular/forms';

// Like the API's @NotBlank: spaces alone don't count as a value.
export const notBlank = Validators.pattern(/\S/);
