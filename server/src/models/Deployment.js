import mongoose from 'mongoose';
import { SERVICE_ENVIRONMENTS } from './Service.js';

export const DEPLOYMENT_STATUSES = ['success', 'failed', 'rolled_back'];

const deploymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    version: {
      type: String,
      required: [true, 'Version tag is required'],
      trim: true,
      maxlength: 40,
    },
    commitSha: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    environment: {
      type: String,
      enum: SERVICE_ENVIRONMENTS,
      default: 'production',
    },
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      default: 'success',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    deployedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

deploymentSchema.index({ userId: 1, deployedAt: -1 });

export const Deployment = mongoose.model('Deployment', deploymentSchema);
