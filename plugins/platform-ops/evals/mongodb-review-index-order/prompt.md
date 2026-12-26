Review the MongoDB access in this code. These two files are everything: there is no repository on disk and no database to connect to.

`src/infrastructure/database/models/ticket-model.ts`
```ts
import { Schema, model } from 'mongoose';

const ticketSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, required: true },
  status: { type: String, enum: ['OPEN', 'PENDING', 'CLOSED'], required: true },
  assigneeId: { type: Schema.Types.ObjectId },
  subject: { type: String, required: true },
  createdAt: { type: Date, required: true },
});

ticketSchema.index({ createdAt: -1, tenantId: 1, status: 1 });

export const TicketModel = model('Ticket', ticketSchema);
```

`src/infrastructure/database/repositories/ticket-repository.ts`
```ts
import { TicketModel } from '../models/ticket-model';

export class TicketRepository {
  async listOpenSince(tenantId: string, since: Date) {
    return TicketModel.find({
      tenantId,
      status: 'OPEN',
      createdAt: { $gte: since },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .select('subject assigneeId createdAt')
      .lean();
  }
}
```
