import mongoose from 'mongoose';

export const SERVICE_ENVIRONMENTS = ['production', 'staging', 'development'];
export const SERVICE_HEALTH_STATUSES = ['healthy', 'degraded', 'down'];

const serviceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    environment: {
      type: String,
      enum: SERVICE_ENVIRONMENTS,
      default: 'production',
    },
    ownerTeam: {
      type: String,
      required: [true, 'Owner team is required'],
      trim: true,
      maxlength: 60,
    },
    repoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    healthStatus: {
      type: String,
      enum: SERVICE_HEALTH_STATUSES,
      default: 'healthy',
    },
    uptimeTarget: {
      type: Number,
      min: 50,
      max: 100,
      default: 99.9,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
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

serviceSchema.index({ userId: 1, name: 1, environment: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);
