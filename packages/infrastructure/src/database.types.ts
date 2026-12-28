
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "approval_log": {
                  Row: {
                    "child_id": string,"created_at": string,"decision": string,"family_id": string,"guardian_id": string | null,"id": string,"message": string | null,"occurrence_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"created_at"?: string,"decision": string,"family_id": string,"guardian_id"?: string | null,"id"?: string,"message"?: string | null,"occurrence_id": string
                  }
                  Update: {
                    "child_id"?: string,"created_at"?: string,"decision"?: string,"family_id"?: string,"guardian_id"?: string | null,"id"?: string,"message"?: string | null,"occurrence_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "approval_log_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "approval_log_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "approval_log_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "approval_log_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "approval_log_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "approval_log_occurrence_id_fkey"
      columns: ["occurrence_id"]
isOneToOne: false
      referencedRelation: "confirmation_queue"
      referencedColumns: ["occurrence_id"]
    },{
      foreignKeyName: "approval_log_occurrence_id_fkey"
      columns: ["occurrence_id"]
isOneToOne: false
      referencedRelation: "occurrence"
      referencedColumns: ["id"]
    }
                  ]
                },"category": {
                  Row: {
                    "created_at": string,"family_id": string | null,"icon": string,"id": string,"name": string,"skill_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"family_id"?: string | null,"icon": string,"id"?: string,"name": string,"skill_id": string
                  }
                  Update: {
                    "created_at"?: string,"family_id"?: string | null,"icon"?: string,"id"?: string,"name"?: string,"skill_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "category_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["skill_id"]
    },{
      foreignKeyName: "category_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skill"
      referencedColumns: ["id"]
    }
                  ]
                },"child": {
                  Row: {
                    "archived": boolean,"avatar": string,"created_at": string,"family_id": string,"id": string,"nickname": string,"school_stage": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"avatar": string,"created_at"?: string,"family_id": string,"id"?: string,"nickname": string,"school_stage": string
                  }
                  Update: {
                    "archived"?: boolean,"avatar"?: string,"created_at"?: string,"family_id"?: string,"id"?: string,"nickname"?: string,"school_stage"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "child_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"child_achievement": {
                  Row: {
                    "child_id": string,"code": string,"earned_at": string,"family_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"code": string,"earned_at"?: string,"family_id": string
                  }
                  Update: {
                    "child_id"?: string,"code"?: string,"earned_at"?: string,"family_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "child_achievement_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "child_achievement_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "child_achievement_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "child_achievement_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"child_device": {
                  Row: {
                    "auth_user_id": string,"child_id": string,"created_at": string,"family_id": string,"id": string,"label": string | null,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id": string,"child_id": string,"created_at"?: string,"family_id": string,"id"?: string,"label"?: string | null,"revoked_at"?: string | null
                  }
                  Update: {
                    "auth_user_id"?: string,"child_id"?: string,"created_at"?: string,"family_id"?: string,"id"?: string,"label"?: string | null,"revoked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "child_device_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "child_device_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "child_device_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "child_device_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"child_skill": {
                  Row: {
                    "child_id": string,"experience": number,"family_id": string,"skill_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"experience"?: number,"family_id": string,"skill_id": string,"updated_at"?: string
                  }
                  Update: {
                    "child_id"?: string,"experience"?: number,"family_id"?: string,"skill_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "child_skill_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "child_skill_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "child_skill_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "child_skill_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "child_skill_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["skill_id"]
    },{
      foreignKeyName: "child_skill_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skill"
      referencedColumns: ["id"]
    }
                  ]
                },"choice_group": {
                  Row: {
                    "created_at": string,"family_id": string,"id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"family_id": string,"id"?: string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"family_id"?: string,"id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "choice_group_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_choice": {
                  Row: {
                    "child_id": string,"choice_group_id": string,"chosen_task_id": string,"day": string,"family_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"choice_group_id": string,"chosen_task_id": string,"day": string,"family_id": string,"updated_at"?: string
                  }
                  Update: {
                    "child_id"?: string,"choice_group_id"?: string,"chosen_task_id"?: string,"day"?: string,"family_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_choice_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_choice_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "daily_choice_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "daily_choice_choice_group_id_fkey"
      columns: ["choice_group_id"]
isOneToOne: false
      referencedRelation: "choice_group"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_choice_chosen_task_id_fkey"
      columns: ["chosen_task_id"]
isOneToOne: false
      referencedRelation: "task"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_choice_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"digest_log": {
                  Row: {
                    "day": string,"family_id": string,"guardian_id": string,"sent_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"family_id": string,"guardian_id": string,"sent_at"?: string
                  }
                  Update: {
                    "day"?: string,"family_id"?: string,"guardian_id"?: string,"sent_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "digest_log_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "digest_log_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    }
                  ]
                },"family": {
                  Row: {
                    "created_at": string,"guardian_pin_hash": string | null,"id": string,"name": string,"pin_failed_attempts": number,"pin_locked_until": string | null,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"guardian_pin_hash"?: string | null,"id"?: string,"name": string,"pin_failed_attempts"?: number,"pin_locked_until"?: string | null,"timezone"?: string
                  }
                  Update: {
                    "created_at"?: string,"guardian_pin_hash"?: string | null,"id"?: string,"name"?: string,"pin_failed_attempts"?: number,"pin_locked_until"?: string | null,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"guardian": {
                  Row: {
                    "auth_user_id": string,"created_at": string,"digest_time": string | null,"display_name": string,"family_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id": string,"created_at"?: string,"digest_time"?: string | null,"display_name": string,"family_id": string,"id"?: string
                  }
                  Update: {
                    "auth_user_id"?: string,"created_at"?: string,"digest_time"?: string | null,"display_name"?: string,"family_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardian_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"help_request": {
                  Row: {
                    "answered_by": string | null,"child_id": string,"created_at": string,"family_id": string,"id": string,"occurrence_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_by"?: string | null,"child_id": string,"created_at"?: string,"family_id": string,"id"?: string,"occurrence_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "answered_by"?: string | null,"child_id"?: string,"created_at"?: string,"family_id"?: string,"id"?: string,"occurrence_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "help_request_answered_by_fkey"
      columns: ["answered_by"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_request_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_request_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "help_request_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "help_request_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_request_occurrence_id_fkey"
      columns: ["occurrence_id"]
isOneToOne: false
      referencedRelation: "confirmation_queue"
      referencedColumns: ["occurrence_id"]
    },{
      foreignKeyName: "help_request_occurrence_id_fkey"
      columns: ["occurrence_id"]
isOneToOne: false
      referencedRelation: "occurrence"
      referencedColumns: ["id"]
    }
                  ]
                },"idempotency_key": {
                  Row: {
                    "actor_id": string,"created_at": string,"key": string,"method": string,"request_hash": string,"response_body": Json | null,"route": string,"status_code": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id": string,"created_at"?: string,"key": string,"method": string,"request_hash": string,"response_body"?: Json | null,"route": string,"status_code"?: number | null
                  }
                  Update: {
                    "actor_id"?: string,"created_at"?: string,"key"?: string,"method"?: string,"request_hash"?: string,"response_body"?: Json | null,"route"?: string,"status_code"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"invite": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"cancelled_at": string | null,"created_at": string,"created_by": string,"email": string | null,"expires_at": string,"family_id": string,"id": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"cancelled_at"?: string | null,"created_at"?: string,"created_by": string,"email"?: string | null,"expires_at": string,"family_id": string,"id"?: string,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"cancelled_at"?: string | null,"created_at"?: string,"created_by"?: string,"email"?: string | null,"expires_at"?: string,"family_id"?: string,"id"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invite_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invite_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"notification": {
                  Row: {
                    "child_id": string | null,"created_at": string,"family_id": string,"guardian_id": string | null,"id": string,"kind": string,"payload": NonNullable<Json>,"read_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id"?: string | null,"created_at"?: string,"family_id": string,"guardian_id"?: string | null,"id"?: string,"kind": string,"payload"?: NonNullable<Json>,"read_at"?: string | null
                  }
                  Update: {
                    "child_id"?: string | null,"created_at"?: string,"family_id"?: string,"guardian_id"?: string | null,"id"?: string,"kind"?: string,"payload"?: NonNullable<Json>,"read_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "notification_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "notification_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    }
                  ]
                },"occurrence": {
                  Row: {
                    "child_id": string,"created_at": string,"current_step": number,"day": string,"decided_at": string | null,"evidence_path": string | null,"family_id": string,"help_requested": boolean,"id": string,"points_snapshot": number,"position": number,"status": string,"submitted_at": string | null,"task_id": string,"title_snapshot": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"created_at"?: string,"current_step"?: number,"day": string,"decided_at"?: string | null,"evidence_path"?: string | null,"family_id": string,"help_requested"?: boolean,"id"?: string,"points_snapshot": number,"position"?: number,"status"?: string,"submitted_at"?: string | null,"task_id": string,"title_snapshot": string,"updated_at"?: string
                  }
                  Update: {
                    "child_id"?: string,"created_at"?: string,"current_step"?: number,"day"?: string,"decided_at"?: string | null,"evidence_path"?: string | null,"family_id"?: string,"help_requested"?: boolean,"id"?: string,"points_snapshot"?: number,"position"?: number,"status"?: string,"submitted_at"?: string | null,"task_id"?: string,"title_snapshot"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "occurrence_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occurrence_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "task"
      referencedColumns: ["id"]
    }
                  ]
                },"pairing_code": {
                  Row: {
                    "child_id": string,"code_hash": string,"created_at": string,"created_by": string,"expires_at": string,"family_id": string,"id": string,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"code_hash": string,"created_at"?: string,"created_by": string,"expires_at": string,"family_id": string,"id"?: string,"used_at"?: string | null
                  }
                  Update: {
                    "child_id"?: string,"code_hash"?: string,"created_at"?: string,"created_by"?: string,"expires_at"?: string,"family_id"?: string,"id"?: string,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pairing_code_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pairing_code_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "pairing_code_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "pairing_code_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pairing_code_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"points_ledger": {
                  Row: {
                    "amount": number,"child_id": string,"created_at": string,"family_id": string,"id": string,"idempotency_key": string | null,"reason": string,"reference_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"child_id": string,"created_at"?: string,"family_id": string,"id"?: string,"idempotency_key"?: string | null,"reason": string,"reference_id": string
                  }
                  Update: {
                    "amount"?: number,"child_id"?: string,"created_at"?: string,"family_id"?: string,"id"?: string,"idempotency_key"?: string | null,"reason"?: string,"reference_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "points_ledger_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "points_ledger_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "points_ledger_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "points_ledger_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"preferences": {
                  Row: {
                    "child_id": string | null,"complexity": string,"contrast": string,"default_support": string,"family_id": string,"font_family": string,"font_level": number,"guardian_id": string | null,"hide_clock": boolean,"id": string,"quiet_hours_end": string | null,"quiet_hours_start": string | null,"read_aloud": boolean,"reduced_motion": boolean,"sounds": boolean,"theme": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id"?: string | null,"complexity"?: string,"contrast"?: string,"default_support"?: string,"family_id": string,"font_family"?: string,"font_level"?: number,"guardian_id"?: string | null,"hide_clock"?: boolean,"id"?: string,"quiet_hours_end"?: string | null,"quiet_hours_start"?: string | null,"read_aloud"?: boolean,"reduced_motion"?: boolean,"sounds"?: boolean,"theme"?: string,"updated_at"?: string
                  }
                  Update: {
                    "child_id"?: string | null,"complexity"?: string,"contrast"?: string,"default_support"?: string,"family_id"?: string,"font_family"?: string,"font_level"?: number,"guardian_id"?: string | null,"hide_clock"?: boolean,"id"?: string,"quiet_hours_end"?: string | null,"quiet_hours_start"?: string | null,"read_aloud"?: boolean,"reduced_motion"?: boolean,"sounds"?: boolean,"theme"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "preferences_child_id_fkey"
      columns: ["child_id"]
isOneToOne: true
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "preferences_child_id_fkey"
      columns: ["child_id"]
isOneToOne: true
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "preferences_child_id_fkey"
      columns: ["child_id"]
isOneToOne: true
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "preferences_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "preferences_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: true
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    }
                  ]
                },"push_token": {
                  Row: {
                    "child_device_id": string | null,"created_at": string,"family_id": string,"guardian_id": string | null,"id": string,"platform": string,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_device_id"?: string | null,"created_at"?: string,"family_id": string,"guardian_id"?: string | null,"id"?: string,"platform": string,"token": string
                  }
                  Update: {
                    "child_device_id"?: string | null,"created_at"?: string,"family_id"?: string,"guardian_id"?: string | null,"id"?: string,"platform"?: string,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_token_child_device_id_fkey"
      columns: ["child_device_id"]
isOneToOne: false
      referencedRelation: "child_device"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "push_token_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "push_token_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    }
                  ]
                },"redemption": {
                  Row: {
                    "child_id": string,"cost_snapshot": number,"family_id": string,"id": string,"requested_at": string,"resolved_at": string | null,"resolved_by": string | null,"reward_id": string,"status": string,"title_snapshot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"cost_snapshot": number,"family_id": string,"id"?: string,"requested_at"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"reward_id": string,"status"?: string,"title_snapshot": string
                  }
                  Update: {
                    "child_id"?: string,"cost_snapshot"?: number,"family_id"?: string,"id"?: string,"requested_at"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"reward_id"?: string,"status"?: string,"title_snapshot"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "redemption_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redemption_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "redemption_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "redemption_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redemption_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "guardian"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redemption_reward_id_fkey"
      columns: ["reward_id"]
isOneToOne: false
      referencedRelation: "reward"
      referencedColumns: ["id"]
    }
                  ]
                },"reward": {
                  Row: {
                    "archived": boolean,"cost": number,"created_at": string,"family_id": string,"icon": string,"id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"cost": number,"created_at"?: string,"family_id": string,"icon": string,"id"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archived"?: boolean,"cost"?: number,"created_at"?: string,"family_id"?: string,"icon"?: string,"id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"school_event": {
                  Row: {
                    "child_id": string,"created_at": string,"day": string,"family_id": string,"id": string,"start_time": string | null,"title": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"created_at"?: string,"day": string,"family_id": string,"id"?: string,"start_time"?: string | null,"title": string,"type": string
                  }
                  Update: {
                    "child_id"?: string,"created_at"?: string,"day"?: string,"family_id"?: string,"id"?: string,"start_time"?: string | null,"title"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "school_event_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "school_event_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "school_event_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "school_event_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"skill": {
                  Row: {
                    "code": string,"id": string,"name": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"id"?: string,"name": string,"position": number
                  }
                  Update: {
                    "code"?: string,"id"?: string,"name"?: string,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"task": {
                  Row: {
                    "archived": boolean,"category_id": string,"choice_group_id": string | null,"confirmation_level": string,"created_at": string,"family_id": string,"free_order": boolean,"icon": string,"id": string,"period": string | null,"points": number,"recurrence": NonNullable<Json>,"scheduled_time": string | null,"school_event_id": string | null,"support_level": string,"timer_minutes": number | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"category_id": string,"choice_group_id"?: string | null,"confirmation_level": string,"created_at"?: string,"family_id": string,"free_order"?: boolean,"icon": string,"id"?: string,"period"?: string | null,"points": number,"recurrence": NonNullable<Json>,"scheduled_time"?: string | null,"school_event_id"?: string | null,"support_level"?: string,"timer_minutes"?: number | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archived"?: boolean,"category_id"?: string,"choice_group_id"?: string | null,"confirmation_level"?: string,"created_at"?: string,"family_id"?: string,"free_order"?: boolean,"icon"?: string,"id"?: string,"period"?: string | null,"points"?: number,"recurrence"?: NonNullable<Json>,"scheduled_time"?: string | null,"school_event_id"?: string | null,"support_level"?: string,"timer_minutes"?: number | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "task_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "category"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "task_choice_group_id_fkey"
      columns: ["choice_group_id"]
isOneToOne: false
      referencedRelation: "choice_group"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "task_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "task_school_event_id_fkey"
      columns: ["school_event_id"]
isOneToOne: false
      referencedRelation: "school_event"
      referencedColumns: ["id"]
    }
                  ]
                },"task_assignment": {
                  Row: {
                    "child_id": string,"family_id": string,"task_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"family_id": string,"task_id": string
                  }
                  Update: {
                    "child_id"?: string,"family_id"?: string,"task_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "task_assignment_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "task_assignment_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "task_assignment_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "task_assignment_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "task_assignment_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "task"
      referencedColumns: ["id"]
    }
                  ]
                },"task_step": {
                  Row: {
                    "id": string,"image": string | null,"position": number,"task_id": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"image"?: string | null,"position": number,"task_id": string,"text": string
                  }
                  Update: {
                    "id"?: string,"image"?: string | null,"position"?: number,"task_id"?: string,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "task_step_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "task"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "child_balance": {
                  Row: {
                    "balance": number | null,"child_id": string,"family_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "child_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"child_progress": {
                  Row: {
                    "child_id": string,"experience": number | null,"family_id": string,"skill_code": string,"skill_id": string,"skill_name": string,"skill_position": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "child_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                },"confirmation_queue": {
                  Row: {
                    "child_avatar": string,"child_id": string,"child_nickname": string,"confirmation_level": string,"day": string,"evidence_path": string | null,"family_id": string,"icon": string,"occurrence_id": string,"points": number,"submitted_at": string | null,"task_id": string,"title": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "occurrence_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occurrence_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "task"
      referencedColumns: ["id"]
    }
                  ]
                },"my_day": {
                  Row: {
                    "child_id": string | null,"choice_group_id": string | null,"confirmation_level": string | null,"current_step": number | null,"day": string | null,"family_id": string | null,"free_order": boolean | null,"icon": string | null,"id": string | null,"item_type": string | null,"period": string | null,"points": number | null,"position": number | null,"scheduled_time": string | null,"school_event_type": string | null,"status": string | null,"step_count": number | null,"support_level": string | null,"task_id": string | null,"timer_minutes": number | null,"title": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"weekly_panel": {
                  Row: {
                    "awaiting_confirmation": number | null,"child_id": string,"day": string,"done": number | null,"family_id": string,"not_done": number | null,"pending": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_balance"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "occurrence_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "child_progress"
      referencedColumns: ["child_id"]
    },{
      foreignKeyName: "occurrence_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "family"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "create_choice_group":
{ Args: { "p_id": string,"p_task_ids": (string)[],"p_title": string }; Returns: undefined
                           },
"create_family":
{ Args: { "p_display_name": string,"p_family_name": string }; Returns: string
                           },
"current_child_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_family_has_pin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"current_family_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_guardian_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"is_guardian":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_hidden_by_choice":
{ Args: { "p_child_id": string,"p_day": string,"p_task_id": string }; Returns: boolean
                           },
"is_task_assigned_to_current_child":
{ Args: { "p_task_id": string }; Returns: boolean
                           },
"period_for":
{ Args: { "p_period": string,"p_time": string }; Returns: string
                           },
"save_task":
{ Args: { "p_child_ids": (string)[],"p_expected_updated_at"?: string,"p_steps": Json,"p_task": Json }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
