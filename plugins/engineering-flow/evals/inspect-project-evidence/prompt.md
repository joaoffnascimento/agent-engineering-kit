Extract the conventions of this project into a project rule. The project is not on disk here: these seven files are all of it. Print the rule in your reply instead of writing a file.

`package.json`
```json
{ "name": "billing-api", "type": "module", "dependencies": { "express": "^5.1.0", "mongoose": "^8.9.0", "zod": "^3.24.0" } }
```

`src/features/invoice/create-invoice-service.ts`
```ts
import { IInvoiceRepository } from './invoice-repository.js';

export class CreateInvoiceService {
  constructor(private readonly deps: { invoiceRepo: IInvoiceRepository }) {}

  async execute(input: ICreateInvoiceInput): Promise<Invoice> {
    const invoice = Invoice.create(input);
    await this.deps.invoiceRepo.save(invoice);
    return invoice;
  }
}
```

`src/features/invoice/invoice-factory.ts`
```ts
export class InvoiceFactory {
  static create(): InvoiceController {
    const invoiceRepo = new InvoiceMongoRepository();
    return new InvoiceController({ createInvoiceService: new CreateInvoiceService({ invoiceRepo }) });
  }
}
```

`src/features/payment/capture-payment-service.ts`
```ts
import { IPaymentRepository } from './payment-repository.js';

export class CapturePaymentService {
  constructor(private readonly deps: { paymentRepo: IPaymentRepository }) {}

  async execute(input: ICapturePaymentInput): Promise<Payment> {
    const payment = await this.deps.paymentRepo.findById(input.paymentId);
    if (!payment) {
      throw new NotFoundError('Payment not found');
    }
    payment.capture(input.amount);
    await this.deps.paymentRepo.save(payment);
    return payment;
  }
}
```

`src/features/payment/payment-factory.ts`
```ts
export class PaymentFactory {
  static create(): PaymentController {
    const paymentRepo = new PaymentMongoRepository();
    return new PaymentController({ capturePaymentService: new CapturePaymentService({ paymentRepo }) });
  }
}
```

`src/legacy/ReportBuilder.ts`
```ts
import mongoose from 'mongoose';

export default class ReportBuilder {
  async build(month: string) {
    return mongoose.connection.collection('invoices').find({ month }).toArray();
  }
}
```

`src/server.ts`
```ts
import express from 'express';
import { InvoiceFactory } from './features/invoice/invoice-factory.js';
import { PaymentFactory } from './features/payment/payment-factory.js';

const app = express();
app.use(express.json());
[InvoiceFactory.create(), PaymentFactory.create()].forEach((controller) => controller.initRoutes(app));
app.listen(Number(process.env.PORT));
```
