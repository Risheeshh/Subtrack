import mongoose from 'mongoose';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS,
} from '../constants/subscription.constants.js';

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: SUBSCRIPTION_CATEGORIES,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    billingCycle: {
      type: String,
      enum: BILLING_CYCLES,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: SUBSCRIPTION_STATUS.ACTIVE,
    },
    trialEndsAt: {
      type: Date,
      required() {
        return this.status === SUBSCRIPTION_STATUS.TRIAL;
      },
    },
    reminderDaysBefore: {
      type: Number,
      min: 0,
      max: 30,
      default: 3,
    },
    paymentMethod: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    url: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    cancelledAt: {
      type: Date,
    },
    paidThrough: {
      type: Date,
    },
    lastPaidAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

subscriptionSchema.index({ user: 1, status: 1 });

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;
