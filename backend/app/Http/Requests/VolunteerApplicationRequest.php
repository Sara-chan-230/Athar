<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class VolunteerApplicationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'campaignId' => ['required', 'integer', 'exists:campaigns,id'],
            'sessionId' => ['nullable', 'integer', 'exists:volunteer_sessions,id'],
            'fullName' => ['nullable', 'string'],
            'email' => ['nullable', 'email'],
            'availability' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
