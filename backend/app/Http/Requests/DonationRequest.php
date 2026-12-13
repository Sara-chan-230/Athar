<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class DonationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return ! $this->user()?->roles()->where('name', 'beneficiary')->exists();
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
            'campaignCity' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'donorName' => ['nullable', 'string', 'max:255'],
            'donorEmail' => ['nullable', 'email', 'max:255'],
            'donorPhone' => ['nullable', 'string', 'max:30'],
            'donorCity' => ['nullable', 'string', 'max:255'],
            'isAnonymous' => ['sometimes', 'boolean'],
            'message' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
